## 1. Setup

- [ ] 1.1 Create the GitHub issue and link it in `proposal.md`. Pending: `gh` is not installed on the dev machine.
- [x] 1.2 Get the maintainer's licence decision for quran.com timings and audio (proposal, decision 1). The maintainer approved the snapshot on 2026-12-03 and left the final call to the implementer; the source is attributed in `manifest.json` and the privacy page.

## 2. Record and replay the learner's voice (A1)

- [x] 2.1 Add optional `heardFromMs`/`heardToMs` (performance.now() clock; the engine shifts the model's take clock) to `WordResult`. Fill them in `tajweedformer-engine.ts` (via the judge's matched tokens) and in `mock-pronunciation-engine.ts`. Unit tests in `recitation-judge.test.ts`. `make check` passes.
- [x] 2.2 Add `src/lib/reader/take-clips.ts`, a pure function: results + recorder offset → per-ayah `{ fromSeconds, toSeconds }` with 0.4 s padding and an arrival-time fallback. Add `take-clips.test.ts`. `make check` passes.
- [x] 2.3 Add `components/reader/hooks/use-take-recorder.ts` (`MediaRecorder`, Blob URL lifecycle, soft failure) and wire it into `useReaderSession` (start, stop, reset, mode change). `make check` passes.
- [x] 2.4 Replace `use-simulated-playback.ts` with `use-recording-playback.ts` (real `<audio>`, same shape). The session report plays the full take and per-ayah clips. `make check` passes. Manual browser check (Chrome, Firefox, Safari macOS and iOS) is still to do.
- [x] 2.5 Add a privacy page and FAQ sentence ("kept in this tab, deleted when you leave"), with `en.json` first. `make check` passes.

## 3. Word sync for reference audio (B2)

- [x] 3.1 Spike: compare the timings to EveryAyah Alafasy on 1:1–1:7, 2:255 and 112. **Verdict: keep EveryAyah.** Its per-ayah files are the same cuts as quran.com's (durations differ by 40–65 ms, audio onset ≈ 0 in both), so verse-relative timings (`segment − timestamp_from`) fit them within the 150 ms goal.
- [x] 3.2 Add `types/recitation-timing.ts` and the port in `data/ports/`. Add the static adapter in `data/adapters/` with tests (malformed segments, missing surah → `null`). `services.ts` is server-only, so the line lives in a new browser twin, `src/data/client-services.ts`. `make check` passes.
- [x] 3.3 Add the `scripts/` `pnpm data:timings` script: fetch 114 chapters, clean the segments, write `public/quran/timings/{n}.json`, with the source named in each file. Result: 6,190 of 6,236 ayat timed. The text's standalone ۞/۩ markers get zero-length slots, and 46 ayat with broken source data get no highlight. 1.2 MB in total; Al-Baqarah is 23 KB gzipped. `make check` passes.
- [x] 3.4 Add `src/lib/reader/word-at-time.ts` (binary search) with tests. `AyahAudioProvider` gets a rAF loop (only while playing) and a subscribe store (`reciting-word-store.ts`), so only the ayah being recited re-renders. The audio source follows the 3.1 verdict. `make check` passes.
- [x] 3.5 `AyahWord` gets the `isReciting` style, passed down from `AyahItem`, in all modes. Respect `prefers-reduced-motion`; the colour change is fine. `make check` passes.

## 4. Verify against the goals

- [x] 4.1 `make build`: the surah route is `○`/`◐`. The timings JSON loads only on ▶. The small sync code (store, adapter, binary search; about 1–2 KB) is in the reader bundle, not lazy, so the 0 KB goal is not quite met. Offline: not added to the service worker, because the reference audio (EveryAyah, another domain) needs a connection anyway.
- [ ] 4.2 DevTools Network during a take and its replay: no request carries audio.
- [ ] 4.3 Check by ear that the highlight is within 150 ms on 1:1–1:7, 2:255 and 112:1–4, and that ayah replay starts within ±0.7 s.
- [x] 4.4 Write an ADR: `docs/adr/0007-local-voice-replay-and-recitation-timings.md`. Archive after the manual checks (2.4, 4.2, 4.3).
