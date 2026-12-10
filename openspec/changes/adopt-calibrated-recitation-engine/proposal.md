# Proposal

## Why

Read with AI marks words red or green with a judge that Quran Lab's engine
rule forbids, and that AGENTS.md says every judgement in this project must
be built on (https://sdk.quranlab.ai/skills/quranlab-sdk/ref/engine.md):

| File | What it does | Why it gives learners bad feedback |
| --- | --- | --- |
| `lib/pronunciation/sequence-alignment.ts` | Edit-distance alignment of the decoded tokens against the ayah | Reads the model's best guess as the last word: one unclear frame becomes a red word, and over a real mistake the final head often still leans to the ayah's text |
| `config/pronunciation.ts` (`wrongWordErrorRatio: 0.25`, `lowConfidence: 0.35`) | Thresholds written in code | Nobody measured how often they mark correct recitation wrong |
| `lib/pronunciation/recitation-judge.ts`, `tajweedformer-engine.ts` | Verdicts from live chunks while the learner recites | The calibration was fitted on whole takes; chunk-by-chunk numbers differ |

Learners also tap the red words and nothing happens: the maintainer reports
many dead clicks on Arabic words in the mic modes (Clarity). They want to know *what* was wrong.
The model can say it (the site, what the ayah has, and the alternative it
heard instead) but only through the documented engine.

GitHub issue: _to be created on approval_ (`gh` is not installed on this
machine; the text is ready in this proposal).

## Goals (measurable)

- **Correct by proof.** The engine passes every case of Quran Lab's engine
  vectors for the loaded calibration in `make check`, within the published
  tolerance (0.001 nats, 0.0001 probability, spans exact, flags exact).
- **Known false-flag rate.** Learners see only `validated` checks at the
  `strict` set: Quran Lab's measured target of at most 0.5 % of places
  checked on correct recitation. The app adds no head and no threshold of its
  own.
- **Fast enough on a low-end Android** (4–8 × Cortex-A53/A55, 2–3 GB RAM,
  Chrome): flags for an ayah of ≤ 75 units (the mean ayah) shown **p95 ≤ 2 s
  after Stop**; zero main-thread long tasks over 50 ms while the engine runs.
- **No dead clicks on red words.** After a take, every tap on a red word
  opens its popup. Target: Clarity dead clicks on surah pages down ≥ 80 % in
  the two weeks after release.
- Surah route stays `○`/`◐` (INVARIANT 6). Surah page first-load JS grows by
  < 3 KB (the engine and the popup load on demand).

## Options considered

| | A. Engine on the main thread, TypeScript | **B. Engine in a Web Worker, TypeScript (recommended)** | C. Engine compiled to WebAssembly (Rust or C) in a worker |
| --- | --- | --- | --- |
| Latency after Stop | Same compute as B, but blocks taps and scrolling: long tasks of seconds on long ayat | Same compute, UI stays responsive; results stream ayah by ayah | Fastest (Quran Lab's C reference: < 1 s for 75 units on one desktop thread) |
| Bundle (estimates, to measure) | No worker chunk | ~15–25 KB worker chunk, loaded after the first Stop | WASM binary 50–150 KB + toolchain |
| Cacheability | Static chunk | Static hashed chunk, cached by the service worker | Same as B |
| Maintenance | One language | One language; the vectors test runs in Vitest | A second language and build toolchain in the repo |
| i18n / RTL | — | — | — |
| Privacy | On device | On device | On device |
| Running cost | 0 | 0 | 0 |

**Recommendation: B.** It meets the latency goal on the mean ayah if the
banded forward of the engine page is used, keeps the UI smooth, and stays in
the codebase's one language. C stays the fallback if the measurement in
task 3.6 misses the goal on the long ayat.

## What Changes

- **BREAKING (behaviour): no live red/green.** While the learner recites, the
  reader only follows their place (current word lit, page follows): the
  engine page allows that because it judges nothing. Flags appear after
  Stop, from the whole take, ayah by ayah.
- **New calibrated engine** (`lib/recitation-engine/`): the 14 steps of the
  engine page (CTC forward and backward over `log_probs` and
  `inter1_log_probs`, the alternatives, fused evidence, flags at `strict`,
  Viterbi spans on `timing_log_probs`, qalqalah on `attr_qalqalah`, and the
  per-word readout), with thresholds read only from `model.calibration`.
- **Engine vectors test** in `make check`, over the fixture file whose
  `calibration_sha256` matches the loaded model, checked against the index's
  `sha256`.
- **Lengthening and shadda in phase 2.** They need a table built once from
  the quran-tajweed-phonetics dataset. v1 ships the site classes, qalqalah
  and the per-word readout, and says that madd and shadda are not checked
  yet.
- **Red-word popup**, small: tapping a red word shows what was wrong, in one
  sentence per flag ("Expected يْ with sukūn. The model heard يَ with a
  vowel."). For qalqalah (and shadda in phase 2) it also shows the model's
  own probability, the one number the model really gives for that check. An
  optional "Read this ayah again" button; nothing starts unless the learner
  presses it. No other score, recordings or letter breakdown.
- **Removed:** the judge, its alignment and its thresholds; every percentage
  built on them (the pronunciation score ring, "Accuracy X%" in the mic bar,
  the accuracy tile). The session report shows counts of what was flagged
  and words read instead.
- **SDK:** upgrade `@quran-lab/tajweedformer` 4.0.3 → 4.1.0 first
  (recommended release; "no code changes needed"), and update the Quran Lab
  declaration: `feedback_source: calibration`, `checks_shown` as shown.

## Out of scope

- Percentages or scores on a word, a letter or a take, other than the
  qalqalah and shadda probabilities the model itself outputs.
- The model's other heads ("Catch more"): each needs a false-flag measurement
  on correct recitation first. A later change.
- Ghunna and tafkheem: no readout exists; never flagged.
- Riwayat other than Hafs: shown as heard, never flagged.
- "Where the books state this rule" citations: these come with the phase 2
  table.

## Capabilities

### New Capabilities
- `recitation-feedback`: how a recitation is judged and what the learner sees
  after a take: the calibrated engine, its proof by vectors, what may show
  (status, set), live place-following without judgement, and the session
  report's counts.
- `recitation-word-detail`: the popup opened from a red word after a take:
  what was wrong, and an optional "read the ayah again".

### Modified Capabilities
- None. `openspec/specs/` has no archived capabilities yet. The in-flight
  `speed-up-recitation-check` change's live-verdict goals stop applying once
  the judge is removed; its incremental decoder stays for place-following.

## Impact

- **Code:** `lib/pronunciation/` (the judge and alignment removed; the
  engine adapter asks for the five heads and calls `session.finish()`), new
  `lib/recitation-engine/` and a worker, `components/reader/` (the red-word
  popup, the mic bar and report copy, `ayah-word.tsx` tap target),
  `config/pronunciation.ts` (judge settings removed), `en.json`.
- **Tests:** an engine vectors fixture (several MB, tests only, never
  bundled), unit tests per engine step.
- **Dependencies:** `@quran-lab/tajweedformer` 4.1.0. No new runtime
  dependency.
- **Privacy:** unchanged. Audio and heads stay on the device (INVARIANT 4).
- **Quran text:** unchanged (INVARIANT 1). The popup draws expected and heard
  sounds from token ids as a phonetic illustration, beside the published
  word, never in its place.
