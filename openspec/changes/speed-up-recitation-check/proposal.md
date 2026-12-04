## Why

The recitation check reacts quickly on an iPhone or a fast Android, but on a
low-end Android the verdicts come late. They fall further behind the longer
the learner reads. After 30 s of backlog the SDK ends the take with
`engine_failed` (`MAX_PENDING_MS` in the SDK's `session.js`).

The model is not ours (`@quran-lab/tajweedformer`, WebAssembly on the CPU,
no WebGPU on the web). Even so, most of the slowness comes from how we use
it. All of the following was read in the SDK source:

| # | Cause | Where | Cost |
| --- | --- | --- | --- |
| 1 | We read `chunk.decoded` on every chunk. The SDK builds it **on the main thread from the whole take so far**: one object per 40 ms frame, plus every token and word. | `tajweedformer-engine.ts:103`, SDK `api/session.js:207`, `api/heads.js:55` | O(take length) per chunk → **O(T²) per take**. About 4,500 frame objects every 320 ms after 3 min, which means GC pauses on 2 GB phones |
| 2 | We compute the 6 default heads, but we use only `log_probs` and `conf`. The engine computes **only the heads it is asked for**. | `listen()` with no `heads`; SDK `tajweed/engine.js:269` | Wasted WASM work on every chunk |
| 3 | The engine runs on **one thread** (`threads: 'off'` is the default). Most cheap Androids have 8 slow cores. | `tajweedformer-model.ts:33` | The SDK measures 31–38 ms per 320 ms chunk on a desktop i9. A low-end phone core is about 6–10× slower, which is near real time |
| 4 | The judge allocates a new DP table every chunk, up to 400 × 600 cells (about 1.2 MB). | `sequence-alignment.ts:35`, `config/pronunciation.ts` | Main-thread time plus garbage, per chunk |
| 5 | Each chunk's words copy `results` and recompute stats over all words (React batches the words of one chunk into one render). | `use-reader-session.ts:139`, `:61` | O(n) per chunk; minor, profile before changing |
| 6 | The model is opened only on the first tap (decrypt + warm-up). | `use-reader-session.ts:81` | Delay before the first verdict |

Causes 1, 4 and 5 run on the **same main thread** that receives the chunks.
On a slow phone they make a slow engine look even slower. When the page
falls behind, the backlog keeps growing because nothing ever drops stale
work.

GitHub issue: _to be created on approval_ (`gh` is not installed on this
machine).

**Goals (measurable).** Measured with the new lag probe (design §5): lag =
`now − (takeStart + chunk.endMs)`, the time from the learner saying a sound
to our verdict.

- **Low-end Android** (4–8 × Cortex-A53/A55, 2–3 GB RAM, Chrome), 3-minute
  take of Al-Baqarah:
  - verdict lag **p95 < 800 ms**
  - lag does not grow during the take
  - main-thread long tasks over 50 ms: **0 during a take**
- **No `engine_failed`** from backlog on takes up to 10 minutes on that phone.
- **iPhone and fast Android:** lag the same or better.
- **The decoded sounds stay identical** to the SDK's `decodedOf`: the same
  ids, times and confidences, bit for bit, checked by a parity test.
- **The verdicts don't depend on the phone's speed:** every chunk is
  judged, in order.
- **One known difference:** the take's last chunk is now judged once as
  non-final, then once more as final. So the last word or two of a take can
  differ from the previous version in edge cases.
- Surah route stays `○`/`◐` (INVARIANT 6). First-load JS grows by < 2 KB.

## What Changes

**Phase 1: do less work per chunk (all devices, low risk).**
- **Incremental CTC decoder.** It reads `chunk.heads` (this chunk only), not
  `chunk.decoded` (the whole take). It keeps the open token across chunks and
  produces the same tokens and `settled` count as the SDK's `decodedOf`.
  Cost: O(T²) → **O(Δ) per chunk**.
- **Ask only for the heads we use:** `heads: ['log_probs', 'conf']`.
- **Bounded memory:** the decoder forgets the sounds the judge has used up
  (a low-water mark, like a consumer offset).
- **Judge:** reuse the DP buffers instead of allocating about 1.2 MB per
  chunk. The algorithm stays the same, so the results stay the same.
- **UI:** only if the probe shows it, make the stats incremental (cause 5).
- **Pre-warm:** in Practice/Memorize mode, open the model at idle time if it
  is already on the device. Never download it without a tap.

**Phase 2: use the phone's other cores.**
- Serve **`Cross-Origin-Opener-Policy: same-origin` +
  `Cross-Origin-Embedder-Policy: credentialless`**, and create the client
  with `threads: 'auto'`. Chrome and Firefox (the low-end Android
  population) get the SDK's threads build on devices with 4 or more cores.
  Safari ignores `credentialless` and keeps one thread, which is fine
  because iPhones are already fast.

**Phase 3: adapt to the device (measure, then decide).**
- A local **device profile**: an exponentially weighted mean of lag and
  real-time factor, kept in `localStorage`, never sent.
- When it says the device is slow, the next take uses the cheaper settings,
  for example a longer chunk context (`c24`, 480 ms) if Quran Lab serves it
  on the web.
- When the lag is high, a calm "Catching up…" hint is shown instead of a
  frozen-looking cursor.

### Decisions (2026-12-05; the maintainer delegated them)

1. **Headers on every page.** Next.js navigates client-side, so a reader
   who arrives through the home page keeps the home page's headers;
   reader-only headers would rarely apply.
   - COOP `same-origin` replaces `same-origin-allow-popups`. No code opens
     a pop-up: sign-in is a redirect, and Stripe is still a placeholder.
   - A build-time kill switch, `CROSS_ORIGIN_ISOLATION=off`, restores the
     old header if a third-party embed breaks.
2. **Contexts.** Quran Lab's docs (`sdk.quranlab.ai/docs/concepts`) answer
   this:
   - The web contexts are `c8_l64` (160 ms), `c16_l64` (320 ms, the
     default), `c24_l72` (480 ms, "the same left context at the larger
     chunk") and `c24_l256`.
   - An app may name a context. "Another context's files are small and are
     fetched on first use" (+0.85 MB for `c24_l72`).
   - Slow tier: `c24_l72`. Offline, it is used only if a previous take
     already fetched it.
3. **Lag stays on the device.** Nothing goes to Sentry, and the privacy
   policy is unchanged. In development, a take's summary is logged to the
   console (lag p50/p95, isolation, cores, profile) instead of an overlay.
4. **No "latest wins" coalescing** (changed from the first draft). The
   judge is stateful, so skipping chunks would make the verdicts depend on
   the phone's speed. Every chunk is judged, in order. Decoding is
   O(new frames), so the cost per chunk is small anyway.

## Options compared

| | A. Page-side efficiency (phase 1) | B. Threads via cross-origin isolation (phase 2) | C. Adaptive tiers per device (phase 3) | D. Server-side inference |
| --- | --- | --- | --- | --- |
| Lag on low-end | Removes the O(T²) growth and the GC pauses; big win on long takes | Engine about 1.5–2.5× faster on 4+ cores (SDK threads build) | Avoids falling behind; quality trade-off | Network RTT 150–600 ms on 3G; fails offline |
| iPhone | Small win | No change (Safari stays on one thread) | No change (fast tier) | Worse offline |
| Bundle | ~1–2 KB (decoder + probe) | 0 | ~1 KB | Server cost |
| Cacheability | No change | Static response headers; pages stay `○`/`◐` | No change | n/a |
| Privacy | No change | No change | Profile stays local | **Breaks INVARIANT 4**: audio leaves the device. Rejected |
| Risk | Low; parity test against the SDK decoder | Medium: every cross-origin resource needs CORS or the credentialless mode; audit task 2.1 | Depends on Quran Lab (decision 2) | n/a |
| Running cost | 0 | 0 | 0 | High |

**Recommendation:** A, then B, then C. A alone removes the growth and the
jank that makes slow phones feel broken. B is the largest raw speed-up for
the engine. C only makes sense once A and B are measured. WebGPU, a smaller
model and quantisation are Quran Lab's to ship, not ours: out of scope.

i18n/RTL: one new UI string ("Catching up…") in `en.json`. Nothing about
layout changes.

## Out of scope

- Changing the model, its quantisation or its WASM engine (Quran Lab owns
  them).
- Moving the judge into a Web Worker. After phase 1 it is O(Δ) and a few
  ms. We revisit only if the probe still shows long tasks.
- Native apps.
