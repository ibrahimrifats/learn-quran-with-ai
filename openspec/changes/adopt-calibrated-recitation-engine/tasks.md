# Tasks

Every task ends with `make check` passing.

## 0. Before code

- [ ] 0.1 Create the GitHub issue from proposal.md (Why, Goals, Out of scope) and link it in proposal.md; verify the link resolves
- [ ] 0.2 With the maintainer's yes, upgrade `@quran-lab/tajweedformer` 4.0.3 → 4.1.0 (`npm install @quran-lab/tajweedformer@4.1.0` per the skill's Update mode); verify the sample clip plays with no microphone and `client.diagnose()` reports `model.calibration` present, and note its `sha256` in design.md
- [ ] 0.3 Read the installed SDK README for `session.finish()`, `heads`, `model.calibration` (web: `json`, `sha256`, `threshold`, `context`) and `model.reference`; record the exact names used in design.md and verify no name in the design is guessed

## 1. Engine vectors fixture

- [ ] 1.1 Add `scripts/fetch-engine-vectors.mjs`: read the index, download the file for the noted calibration (else the newest), check `sha256`, write `apps/web/test/fixtures/engine-vectors/<sha>.json`; verify a wrong hash exits non-zero
- [ ] 1.2 Run it and commit the fixture; verify the fixture is not reachable from any import under `src/` (grep) and `pnpm build` output size is unchanged

## 2. The engine (pure TypeScript, `lib/recitation-engine/`)

- [ ] 2.1 `calibration.ts`: typed lookups for `fusion.*`, `sites.<class>.{status,thresholds}`, `qalqalah.*`, `word.*`, `madd.min_short_vowels`, with `calibration_changes` applied to a copy; unit tests on the fixture's calibration
- [ ] 2.2 `ctc.ts`: full forward and backward in log space (double precision), inter1 word-bar folding (step 2); test that LL(A, P) matches the vectors' path cases
- [ ] 2.3 `alternatives.ts`: sites and alternatives in step 5 order, class of each (step 6); test the order and classes on a hand-built 3-word path
- [ ] 2.4 Windowed forward joining forward and backward variables, with the 40-nat band bound (step 3); test against the full forward on 20 random alternatives per case, within 1e-9
- [ ] 2.5 `evidence.ts`: fusion, NaN → -30, clip after fusing, best per class, flags strictly above threshold, site class by value then calibration order (steps 7–9); verify every `sites` entry of the vectors (fused, flagged per set, site_class)
- [ ] 2.6 `spans.ts`: Viterbi on `timing_log_probs` with the tie rules (step 10); verify `spans` exact on every case
- [ ] 2.7 `qalqalah.ts` and `word-readout.ts` (steps 12, 14); verify `qalqalah` and `words` entries of the vectors
- [ ] 2.8 `run-ayah.ts` entry and `recitation-engine.vectors.test.ts` over every case with heads (own or `heads_from`), every set it carries, with `opt_in` and `mutation` inputs; verify 100 % of cases pass at the file's tolerance
- [ ] 2.9 Checkpointed forward for paths over 300 units; test equal results to the plain forward on the longest vectors case, and peak memory below the plain version

## 3. Worker, segmentation and measurement

- [ ] 3.1 `recitation-engine.worker.ts`: receives transferred heads, calibration, context and the ayat; posts one result per ayah in order; cancels on a newer take id; test the message protocol with a fake worker
- [ ] 3.2 Multi-ayah segmentation (design §4): concatenated alignment, per-ayah frame windows, joined detection relative to the take's median word gap; test that a single-ayah case gives the same numbers as without segmentation
- [ ] 3.3 Test that a two-ayah concatenation of vectors cases flags nothing its two parts alone don't, and that a joined end suppresses flags in the first ayah's last word
- [ ] 3.4 Engine adapter: ask for the five heads, `session.finish()` after Stop, hand heads and `model.reference` units to the worker; with no calibration, return "unavailable" and no flags; unit test with the mock engine
- [ ] 3.5 Dev-only live check route `/[locale]/dev/engine-check` (404 in production): every sample clip on the CPU engine in each context, compared with the vectors; verify it prints pass, or "No engine vectors for calibration <sha256> yet."
- [ ] 3.6 Measure on a low-end Android (4–8 × A53/A55, 2–3 GB, Chrome): p95 time from Stop to flags for ayat ≤ 75 units, the longest ayah, main-thread long tasks during the check, and live lag with five heads vs two; write the numbers in design.md; verify the goal (≤ 2 s p95, 0 long tasks) or open the WebAssembly fallback task

## 4. Reader: follow live, flags after Stop

- [ ] 4.1 Replace `RecitationJudge` with a place cursor over decoded tokens that outputs a position only; test it never yields a status and keeps up with the sample clips
- [ ] 4.2 Session state: `followPosition`, `ayahChecks`, `flagLinesByAyah`; "Read again" drops checks from the ayah on; update `session-stats` tests
- [ ] 4.3 Reader UI: current word lit live, no red/green during a take; "Checking…" in the mic bar until the last ayah is done; flagged words red after; verify in `make dev` with the mock engine
- [ ] 4.4 Remove the judge, `sequence-alignment.ts`, the judge settings in `config/pronunciation.ts`, the pronunciation score ring, the mic bar's "Accuracy X%" and the accuracy tile; report shows "N words read" and "N places to review"; verify `grep -r wrongWordErrorRatio\|pronunciationPercent src` is empty
- [ ] 4.5 UI text in `en.json` (checking, report counts, unavailable state, disclaimer); verify no hard-coded strings (lint) and RTL layout in `ar` and `ur`

## 5. Red-word popup

- [ ] 5.1 Flagged words become buttons after a take in the mic modes (accessible name "Ayah 2:2, word 4"); unflagged words stay plain; test that a tap opens the popup only on a red word and only when no take runs
- [ ] 5.2 Popup shell (`word-popup/`, dynamic import): bottom sheet on phones, popover on wide screens; closes on Escape, close button and outside tap; focus returns to the word; test keyboard behaviour
- [ ] 5.3 One sentence per flag kind from `en.json`, glyphs built from token ids beside the published word; for qalqalah, the model's P(burst) shown as a percentage; unit test every kind and that site flags show no number
- [ ] 5.4 Optional "Read this ayah again" button calling `retryAyah` only when pressed; test that closing the popup leaves results unchanged and starts nothing
- [ ] 5.5 Footer disclaimer; verify the popup's text has no ruling words and no number except the qalqalah/shadda probability (test over `en.json` keys)

## 6. Integration and release

- [ ] 6.1 `pnpm build`: surah route still `○`/`◐`; surah first-load JS grows < 3 KB; worker and popup are separate chunks
- [ ] 6.2 End to end in `make dev` on a real phone: recite 2:1–2:3 with a deliberate vowel added on 2:2's رَيْبَ, Stop, see the red word, tap it, read the sentence, close it (nothing starts), tap again and choose Read this ayah again
- [ ] 6.3 Update `docs/architecture.md` (recitation pipeline) and add an ADR in `docs/adr/` for "judgements only from the calibrated engine"
- [ ] 6.4 After release, update the Quran Lab declaration (`feedback_source: calibration`, `checks_shown`), and verify `GET /v1/setup/check` passes

## Workflow follow-up

- Phase 2 change: lengthening and shadda table from quran-tajweed-phonetics, citations "Where the books state this rule".
- Later, measured change: "Catch more" heads, each with a false-flag measurement on correct recitation.
- Archive with `openspec-archive-change` after review; close the issue.
