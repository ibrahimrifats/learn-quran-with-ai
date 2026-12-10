# Design

## Context

See proposal.md for the why. The current pipeline is:

```
model.listen({ heads: ['log_probs','conf'] })  →  StreamingCtcDecoder (per chunk)
  →  RecitationJudge (alignment + thresholds, live)  →  WordResult per word  →  reader
```

What we keep:
- `tajweedformer-model.ts`: loading, device contexts, prewarm.
- `StreamingCtcDecoder`: it now only follows the reader's place, which judges nothing.
- `expected-recitation.ts`: `model.reference` units and the mapping from model words to display words.
- The recorder and `take-clips.ts`.
- Ayah audio with word timings (`ayah-audio-context.tsx`).

The engine's rules and steps are on https://sdk.quranlab.ai/skills/quranlab-sdk/ref/engine.md. This design follows them and doesn't restate them.

## Goals / Non-Goals

**Goals:** one engine module that reads only SDK outputs and the loaded calibration, proven by vectors. It runs in a worker and gives results per ayah. Then the session state, the reader and the new popup consume those results.

**Non-Goals:** speeding up the live decoder (done in `speed-up-recitation-check`), and changes to the model, contexts or prewarm.

## Decisions

### 1. Two phases per take: follow live, judge after Stop
- **During the take:** the decoder's tokens move a place cursor (current word, auto-scroll). This replaces `RecitationJudge`.
  - The cursor uses a small monotonic matcher over the decoded tokens and the expected units.
  - Its output is a position only. It never produces a status.
  - The engine page explicitly allows following the reader's place this way.
- **At Stop:** `session.finish()` returns the five heads: `log_probs`, `inter1_log_probs`, `timing_log_probs`, `attr_qalqalah`, `gem`. These go to the worker with the expected units of the ayat the cursor passed.
- **Alternative rejected:** running the engine on rolling windows during the take. The engine page forbids flags from live chunks.
- **Cost:** asking for 5 heads instead of 2 adds WASM work per chunk. Measure this in task 3.6 against the `speed-up-recitation-check` lag goal. If it hurts slow phones, the `inter1`/`timing`/`attr`/`gem` heads may come only from `finish()`, if the SDK computes them then. Check in the SDK README before deciding.

### 2. Engine module: `lib/recitation-engine/`, pure TypeScript, double precision
- One file per step group, each under 600 lines:
  - `ctc.ts`: forward, backward and a windowed forward with the band bound
  - `alternatives.ts`: sites and the alternatives in the step 5 order
  - `evidence.ts`: fusion, clip, best per class, flags
  - `spans.ts`: Viterbi on `timing_log_probs`
  - `qalqalah.ts`
  - `word-readout.ts`
  - `run-ayah.ts`: the one entry point
- Inputs are plain arrays (Float64Array views of each head), the calibration JSON and the context. There are no SDK types inside, so the vectors test runs in Node and Vitest.
- `calibration.ts` reads every threshold through typed lookups of the calibration JSON: `sites.<class>.thresholds.strict`, `sites.<class>.status`, `fusion.a.*`, `fusion.clip`, `qalqalah.*`, `word.*`. No number is written in code.
- **Complexity** per ayah of U units over T frames:
  - forward and backward: O(U·T) time and space, per head;
  - each alternative: O(w·B), with w the window and B the band.
  - About 37·U alternatives per ayah gives O(U·(U·T)) without the trick, but O(U·T + U·w·B) with it.
  - Memory: 2 heads × 2 directions × (2U+1)·T doubles. For U = 75 and T = 500, that is about 2.4 MB, freed after each ayah.
  - The longest ayah (802 units, about 3,000 frames) is about 77 MB. Too much for 2 GB phones, so for U > 300 the worker checkpoints the forward variables every √T frames and recomputes between checkpoints (time × ~2, memory ÷ ~√T).

### 3. Worker and delivery
- `recitation-engine.worker.ts`, loaded with `new Worker(new URL(…), { type: 'module' })` on the first Stop. The chunk is hashed, static and cached by the service worker.
- Heads are transferred as `ArrayBuffer`s with zero copy.
- The worker posts `{ ayahIndex, flags, spans, words }` per ayah, in order. The session merges them into state.
- A new take or Start over terminates the run by take number, like the existing `takeRef`.
- **Alternative rejected:** the main thread (option A of the proposal).
- **Fallback:** WebAssembly (option C), only if task 3.6 misses the goal.

### 4. Several ayat in one take
- The engine reads one ayah from its start to its stop. The engine page says: for several ayat in one take, use each ayah's units in turn, where the learner stopped at its end.
- The worker first aligns the concatenated path of the ayat read on `timing_log_probs` (step 10 over all of them). That places each ayah's frames.
- It then runs steps 1–9 and 11–14 for each ayah on the frames from the previous ayah's last unit to the next ayah's first unit.
- **Joined or stopped:** the ayah stopped when the blank between its last unit and the next ayah's first unit lasts at least one word gap of the take. Otherwise it was joined, and flags in its last word are suppressed.
  - "One word gap" is the median blank span between words in the same take.
  - That makes it relative to the learner's own pace, not a fixed number.
  - Suppression can only remove flags, so an error here never adds a false flag.
  - Proven against the vectors' single-ayah cases (a take of one ayah gives the same numbers as without segmentation) and by a test that a two-ayah concatenation flags nothing that its two parts alone don't.
- Whether the calibration holds on ayat cut from a longer take is not covered by the published vectors. This is the one open question, below, for Quran Lab.

### 5. Session state
- `WordResult.status` is gone from live updates.
- The session keeps:
  - `followPosition`, for the live cursor;
  - `ayahChecks: Map<ayahIndex, AyahCheck>`, with `AyahCheck = { flags: Flag[], wordSpansMs, isJoinedEnd }`.
- `Flag` holds:
  - `word` (display index);
  - `kind` (`vowel_sub` … `cons_del`, `qalqalah`, `word`);
  - `expected: number[]` and `heard: number[]` (token ids of the window and its alternative).
- `statusLinesByAyah` becomes `flagLinesByAyah`: one character per word, flagged or not. It is still a string, so the memoised ayah rows keep their cheap equality.
- The "Read again" rewind from the previous change works on ayat: it drops `ayahChecks` from the ayah on.

### 6. The red-word popup
- `components/reader/word-popup/`, loaded with `next/dynamic` on the first tap of a red word. Only flagged words are buttons; the others stay plain text.
- **Sentence:** chosen from `en.json` by flag kind and filled with token names. Example: `wordPopup.flags.vowel_ins` = "Expected {expected}. The model heard {heard}."
  - The glyphs are built from token ids: consonant letter plus fatha, kasra, damma, sukūn or long vowel. They show beside the published word, never in its place (INVARIANT 1).
  - No LLM, no free text.
- **The one number:** for a qalqalah flag, P(burst); for a shadda flag (phase 2), P(held). These are the model's own probabilities, the values the calibration's thresholds are fitted on, shown as they are ("31 %"). Site flags (vowels, letters) have no probability: their evidence is a log-likelihood ratio, so they show the sentence only.
- **"Read this ayah again":** optional. It calls `session.retryAyah(ayahIndex)` only when pressed; closing the popup changes nothing.
- **Footer:** "Automatic feedback can be wrong and doesn't replace a qualified teacher."
- On phones it opens as a small bottom sheet; on wider screens, a popover anchored to the word.

### 7. Vectors in tests
- `scripts/fetch-engine-vectors.mjs` (manual, run by a maintainer):
  - reads `https://sdk.quranlab.ai/engine-vectors/index.json`;
  - downloads the file for the calibration of the model the app is served (sha256 from a dev diagnosis);
  - checks the `sha256`;
  - writes `apps/web/test/fixtures/engine-vectors/<sha>.json`.
- The fixture is committed and never imported by app code. `recitation-engine.vectors.test.ts` runs every case with heads, as the engine page's "Prove it" says.
- **Live check:** a dev-only route `/[locale]/dev/engine-check`. It returns 404 in production builds and does nothing on the surah route. It runs every sample clip on the CPU engine in each context and compares with the vectors. A maintainer runs it before each release that changes the SDK or the engine.

### 8. Declaration
After release, update the app's Quran Lab declaration: `feedback_source: calibration`, and `checks_shown: vowels, length, letters, qalqalah, other`. `madd` and `shadda` join in phase 2.

## Risks / Trade-offs

- **[Learners lose live red/green]** → The current word stays lit and the page follows. Flags arrive about 1–2 s after Stop with a "Checking…" state. The mic bar says "Stop to see your feedback".
- **[Engine too slow on long ayat on low-end phones]** → band bound, worker, checkpointing, progressive results. WebAssembly is the fallback, decided by measurement (task 3.6).
- **[Five heads raise live lag]** → measure first (Decision 1). Ask only `finish()` for the extra heads if the SDK allows it.
- **[Fewer mistakes caught than today's judge appears to catch]** → true by design: today's red marks include unmeasured false flags. The strict set misses many real mistakes (engine page: about a third of vowel mistakes caught). The "Catch more" heads are a later, measured change.
- **[Vectors exist only for some calibrations]** → the unit test runs on the newest published file. The live check says "No engine vectors for calibration <sha256> yet." when none matches.
- **[Ayah segmentation not covered by vectors]** → unclear joins are suppressed, and Quran Lab is asked (Open Questions).

## Migration Plan

1. Upgrade the SDK to 4.1.0, run the sample clip and `client.diagnose()`.
2. Land the engine and its vectors test without wiring it in. `make check` is green.
3. Switch the reader: live following plus flags after Stop. Remove the judge, the alignment and the percentages in the same PR, so there is never a mix.
4. Add the red-word popup.
5. Release, then update the declaration.

**Rollback:** revert the PR of step 3. The judge comes back with its known problems. No data migration is involved.

## Open Questions

- **For Quran Lab:** do the calibration's thresholds hold for ayat cut from a multi-ayah take with the frame windows of Decision 4? Their vectors cover single-ayah clips. Until they answer, the design suppresses flags at unclear joins. Their answer changes only whether that suppression can be relaxed, not the approach. I can send this question to Quran Lab if you approve the text.
