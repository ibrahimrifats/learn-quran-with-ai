## Context

- `tajweedformer-engine.ts` opens a take with `model.listen()` and, for
  every chunk, does two things:
  - reads `chunk.decoded`, which `toHeardUpdate` turns into the judge's
    input
  - runs `RecitationJudge.update`
- SDK 4.0.3 facts this design relies on (read in `node_modules`):
  - `chunk.decoded` is a lazy getter. It calls `decodedOf()` over the
    session's whole append-only `log_probs`/`conf` (`api/session.js:207`).
  - `decodedOf` is greedy CTC (`api/heads.js:55`). It works in four steps:
    - take the top-1 token per 40 ms frame
    - merge runs of the same token, and drop blanks
    - a token's confidence is the mean `sigmoid(conf)` over its 20 ms
      frames
    - `settled` is the token count, minus 1 when the last run touches the
      last frame
  - Frames never change after they are emitted.
  - `listen({ heads })` selects the heads, and the engine computes only
    those (`tajweed/engine.js:269`). `log_probs` is always computed.
  - Chunks wait in a queue of at most 256; past that the oldest are dropped.
    A take whose engine is more than 30 s behind the mic ends with
    `engine_failed`.
  - `threads: 'auto'` gives the threads build when the page is
    cross-origin isolated and the device has 4 or more cores.

## Decisions

### 1. Incremental CTC decoder (`lib/pronunciation/streaming-ctc-decoder.ts`)

A pure class, with no SDK import, so it can be unit-tested.

```
push(logProbs: Float32Array, conf: Float32Array | null, n40: number): void
tokens: HeardToken[] (append-only; ids, firstMs, lastMs, confidence)
settledCount: number
finish(): void      // the open token becomes settled
```

- **State carried between chunks:**
  - the frame index
  - the last frame's top-1 id
  - the open token: its start frame, and its confidence sum and count
- **Per chunk:** an argmax over `n40 × 38` floats, with a run-length update.
  - Time: **O(n40 × V)**, about 300 float compares for a 320 ms chunk.
  - Space: O(tokens).
- **Blanks and word bars:** blanks are dropped by the decoder. Word bars are
  dropped when the `HeardUpdate` is built, as today (`ignoredTokenIds`).
- **Parity:** for the same frames, it MUST give the same tokens, timings,
  confidences and `settled` as `decodedOf`. A test feeds random
  `log_probs`, split into random chunk sizes, to both and compares.
- **The final call stays as it is:** `session.finish()` →
  `heads.decoded()` once, O(T) once per take.
- **Pattern:** *incremental view maintenance*. The engine's frames are an
  append-only log. We keep a materialised view (the tokens) up to date from
  the deltas, instead of recomputing it from the whole log.

### 2. Bounded token log

The judge only reads tokens from `consumedTokens` on. The decoder exposes
`dropBefore(index)` and keeps a base offset, so memory stays O(pending)
however long the take. This is *log retention by low-water mark*, the same
idea as a Kafka consumer offset. It also removes the `tokens.slice(...)`
copy in the judge.

### 3. Every chunk is judged, in order (coalescing rejected)

The first draft judged only the newest state of a burst of chunks ("latest
wins"). It is rejected:

- `RecitationJudge` is stateful. Its cursor moves with every judged word,
  so judging chunks 1, 2, 3 one at a time is not always the same as judging
  only chunk 3.
- With coalescing, the same recitation could get a different verdict on a
  slow phone than on an iPhone. For a learning app, **determinism**
  (verdict = f(audio), not f(audio, CPU)) matters more than a few ms.

With O(Δ) decoding and reused tables, judging every chunk is cheap.

**A missed chunk** (the SDK drops waiting chunks past 256) is detected from
`chunk.firstFrame`. That take then falls back to the SDK's `chunk.decoded`,
which is correct, only slower.

**The end of a take.** The SDK's final chunk is not marked without reading
`decoded`. So after the loop, `finish()` returns the take's heads:

- If every frame reached the decoder, its run is closed and the judge gets
  one final update.
- Otherwise, the heads are decoded once, in O(T).

### 4. Fewer heads, reused buffers, pre-warm

- `listen({ heads: ['log_probs', 'conf'] })`. If `conf` is missing,
  `confidence` stays `null`, which the judge already handles.
- `alignToExpected` takes an optional scratch `{ cost: Int32Array,
  step: Uint8Array }` and grows it only when needed. The algorithm is
  unchanged.
- **Pre-warm.** It runs when the reader mounts in Practice or Memorize mode
  and `tajweedModelBytes() > 0`. Then `requestIdleCallback` (with a
  `setTimeout` fallback for Safari) → `loadTajweedModel()`. There is no
  download without a tap. Failures are swallowed, and the tap path reports
  them as today.

### 5. Lag probe and device profile

The code is split by job:

- `inference-lag.ts`: the histogram and the hint switch. Pure code.
- `device-profile.ts`: the policy, pure, plus the `localStorage` adapter.
- `take-metrics.ts`: the glue for one take.

How it works:

- **The measure:** `lagMs = performance.now() − (clockZero + chunk.endMs)`,
  taken when the chunk has been judged.
- **Per take:** a histogram of 50 ms buckets (200 of them, 0–10 s):
  - O(1) to add a sample, O(buckets) for a percentile
  - fixed memory, however long the take
- **Utilisation (ρ)** = p95 lag ÷ chunk length. That is about the engine's
  real-time factor, and it does not depend on the chunk size. Raw lag
  would not work: switching to 480 ms chunks changes the number we
  measure, and the tier would flip every take.
- **After a take:** `ρ = 0.3·take + 0.7·old`, an exponentially weighted
  moving average.
  - Each take is capped at 3, so one busy moment cannot pin the tier.
  - A take with fewer than 10 chunks is ignored.
  - Stored in `localStorage` under `noor-asr-profile-v1`, with a version
    field.
- **The tier:**
  - slow when ρ > 0.7
  - fast again only when ρ < 0.35
  - the gap between the two is hysteresis
- **Privacy:** never sent. In development, a take's summary goes to the
  console.
- **Hint:** "Catching up…" shows when the live lag is over 1.5 s, and hides
  below 0.8 s (hysteresis again).
  - It replaces the dock's title in place, with no layout shift.
  - A hidden `aria-live="polite"` region announces it once.

### 6. Cross-origin isolation (phase 2)

- **Headers:** `next.config` `headers()` adds `Cross-Origin-Opener-Policy:
  same-origin` and `Cross-Origin-Embedder-Policy: credentialless`.
  - They are static response headers. The route still reads no request
    headers, so the surah route stays `○`/`◐`.
- **The client:** `TajweedClient.create({ ..., threads: 'auto' })`.
  - Not isolated (Safari, or an old Service Worker copy): the SDK falls
    back to one thread on its own. It never breaks.
- **Why `credentialless` and not `require-corp`:**
  - EveryAyah MP3s and other no-cors loads keep working, sent without
    cookies.
  - `require-corp` would block them unless EveryAyah sent CORP headers.
- **Audit (task 2.1):** every cross-origin load on a reader page:
  - EveryAyah audio, `<audio>` and the offline download `fetch`
  - the Quran Lab loader, its frame and the model files
  - Supabase, Sentry, Stripe, fonts and images
- **The service worker** must keep these headers on cached HTML, or the
  offline reader is not isolated. That only means one thread, not breakage,
  but it should be fixed.

### 7. Tier policy

The contexts come from Quran Lab's docs (`/docs/concepts`).

- **Slow tier:** `listen({ context: 'c24_l72' })`, 480 ms chunks with
  almost the default's left context.
  - Half as many engine calls, postMessages, decodes and judge runs per
    second.
  - Each verdict waits up to 160 ms longer.
  - Whether the engine itself is faster per second of audio has to be
    measured: attention over 24 + 72 frames versus 16 + 64.
  - Used only if the context is in `model.contexts`, and when offline only
    if a past take fetched it (`stagedContexts`).
- **Fast tier:** the model's default context.

## Complexity

| Step | Before | After |
| --- | --- | --- |
| Decode per chunk | O(T·V) on the main thread, plus T objects allocated | O(Δ·V), no per-frame objects |
| Decode per take | O(T²·V) | O(T·V) |
| Judge per chunk | O(P·W) (P ≤ 400 pending, W ≤ 600 window) | Same work, no new tables |
| Judge memory per run | new (P+1)(W+1) × 5 B | reused buffer |
| Token memory | O(T) | O(P) |

## Risks

- **Decoder drift** from the SDK in a future version. The parity test
  pins it. If `decodedOf` changes, the test fails on the SDK upgrade.
- **COOP/COEP regressions** in third-party embeds. Mitigations: the audit,
  a manual check on Chrome Android and iOS Safari, and the headers revert
  in one line.
- **Pre-warm memory** on 2 GB phones. It runs only in practice modes, and
  only when the model is already on the device.
