## Context

- `useReaderSession` drives a take. Its engine is `PronunciationEngine`
  (`src/types/pronunciation.ts`). The real engine,
  `tajweedformer-engine.ts`, calls `model.listen()`, which opens the mic
  inside the SDK's sandboxed frame.
- The decoded tokens carry `firstMs`/`lastMs` on the take clock.
  `RecitationJudge` sees them but `WordResult` drops them. Today it only has
  `durationSeconds`.
- `use-simulated-playback.ts` fakes the report's players with
  `setInterval`.
- `AyahAudioProvider` keeps one shared `<audio>` for reference recitation
  (EveryAyah, one MP3 per ayah, `src/config/recitation.ts`).
- Arabic words are `text.split(/\s+/)` (`session-stats.ts`). The word count
  matches quran.com's word positions (checked: 1:7 has 9 in both; waqf marks
  are attached to words, not separate).
- QuranCDN response, checked live for chapter 1:
  `GET api.qurancdn.com/api/qdc/audio/reciters/7/audio_files?chapter=1&segments=true`
  returns `verse_timings[].segments = [[wordPosition (1-based), startMs, endMs], …]`,
  measured against the **chapter** MP3.
  - Some segments are malformed (`[1]`, `[2]`).
  - The last `timestamp_to` can exceed the file's duration.

## Decisions

### A. Recording

- **Second stream, not a tap into the SDK.** We can't reach the SDK's
  stream. Browsers allow several `getUserMedia` captures of the same device.
  Constraints: `echoCancellation: false, noiseSuppression: false` so the
  replay sounds like the learner.
- **Start together.** The recorder starts right before `engine.start()`, and
  the offset between the recorder start and the SDK's take clock is
  measured. Ayah start = first word `firstMs` + offset − 0.4 s, clamped to 0.
- **Extend `WordResult`** with optional `startMs`/`endMs`, filled from the
  judge's matched tokens. The mock engine fills them from its script.
  Optional fields keep the change compatible.
- **Memory:** about 1 MB per minute of Opus. One take only. The previous
  Blob URL is revoked on a new take, a reset or unmount.
- **Failure is soft.** If `MediaRecorder` is missing or the second stream
  fails, practice still works and the report shows the existing "no
  recording" text.

### B. Word sync

- **Data shape** (`src/types/recitation-timing.ts`):
  `{ reciter: string; audio: "ayah" | "chapter"; ayat: Record<ayahNumber, { fromMs: number; toMs: number; words: [startMs, endMs][] }> }`.
  Words are indexed from 0. Malformed segments are dropped at build time,
  and the gaps are filled by holding the previous word.
- **Port:** `RecitationTimingReader.getSurahTimings(surah): Promise<SurahTimings | null>`.
  The adapter reads `/quran/timings/{surah}.json` (or
  `NEXT_PUBLIC_QURAN_DATA_BASE_URL`). It is client-side, cached per surah in
  a `Map`, and the service worker covers offline.
- **Lookup:** binary search on word start times. That is O(log w) per frame,
  where w is at most 129 words, so it is negligible. The rAF loop runs only
  while `status === "playing"` and stops on pause, end or unmount. React
  state is updated only when the word index changes, so there are about 2–3
  re-renders a second, not 60.
- **Static pages:** nothing is read on the server. The highlight is client
  state, and INVARIANT 6 holds.

## Risks / Trade-offs

- **EveryAyah vs quran.com edits differ.** This is the spike in task 3.1. If
  the drift is more than 150 ms, switch the timed reciter's audio to
  quran.com's files and play by seek (`fromMs` → `toMs`).
- **iOS Safari with two mic streams.** Verified in task 2.4. Fallback: no
  replay on that browser, and the rest still works.
- **Licence of snapshotted timings.** This needs maintainer sign-off
  (proposal). If it isn't given, B1 (runtime fetch) uses the same port, so
  only the adapter changes.
