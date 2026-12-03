# 0007: Local voice replay and static recitation word timings

Status: accepted (2026-12-03). OpenSpec change: `add-voice-playback-and-word-sync`.

## Context

- The session report's "Hear your voice" players ran on a fake timer. The AI
  model's microphone stream lives inside the Quran Lab SDK's sandboxed frame,
  and we can't read it.
- Reference recitation (EveryAyah, one MP3 per ayah) had no word timings, so
  the reader could not show which word was being recited.

## Decision

1. **Voice replay.**
   - A second `getUserMedia` stream, beside the SDK's, is recorded with
     `MediaRecorder` (`use-take-recorder.ts`).
   - The audio exists only as in-memory Blob URLs. It is never uploaded, and
     it is deleted on Start over, on mode change and when the page closes.
   - Ayah clips come from the model's token times (`WordResult.heardFromMs`/
     `heardToMs`, on the `performance.now()` clock), padded by 0.4 s
     (`take-clips.ts`).
2. **Word timings.**
   - quran.com's timings for Mishari Al-Afasy (QuranCDN reciter 7) are
     snapshotted by `pnpm data:timings` into
     `public/quran/timings/{surah}.json`. This is the same static-JSON
     approach as ADR 0004.
   - They are relative to each ayah, which fits the EveryAyah files: those
     are the same cuts, within 65 ms.
   - Ayat whose word count differs from our text are dropped rather than
     guessed.
3. **Client composition root.** `src/data/client-services.ts` wires ports
   that are used only in the browser after a user action (here
   `RecitationTimingReader`). `services.ts` stays server-only.

## Consequences

- Recitation still never leaves the device (INVARIANT 4). The privacy page
  and FAQ say the replay stays in the tab.
- No runtime call to quran.com. Timings are cached like other Quran data,
  and surah pages stay static (INVARIANT 6).
- Changing the reciter means both a new audio base URL and a re-run of the
  timings script for a reciter quran.com has timed.
- About 0.7% of ayat (46) have no highlight, because the source data for
  them is broken.
