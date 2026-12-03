## Why

Two gaps in recitation practice:

1. **"Hear your voice" plays nothing.** The session report's players are
   driven by `use-simulated-playback.ts`, which is a clock with no audio. The
   learner's voice is never recorded. The pronunciation SDK
   (`@quran-lab/tajweedformer`) owns its microphone stream inside a sandboxed
   frame and does not hand the audio back.
2. **Reference recitation has no word sync.** The ▶ button plays one
   EveryAyah MP3 per ayah. Those files carry no word timings, so the reader
   cannot see which word the reciter is on.

GitHub issue: _to be created on approval_ (link here; `gh` is not installed
on this machine).

**Goals (measurable):**

- **A. Voice playback:**
  - After a take, "Play full" plays the learner's real recording.
  - Each ayah's ▶ starts within ±0.7 s of that ayah's first recited word.
  - The recording never leaves the device: zero network requests carry it.
- **B. Word sync:**
  - While reference audio plays, the highlighted Arabic word matches the
    spoken word within 150 ms. Checked by ear on 1:1–1:7, 2:255 and 112:1–4.
  - The surah page's first-load JavaScript grows by **0 KB**. The sync code
    is a lazy chunk, and the timings are fetched only when ▶ is pressed.
  - The surah route stays `○`/`◐` (INVARIANT 6).

## What Changes

### A. Record and replay the learner's voice

- New `useTakeRecorder` hook. It opens a second `getUserMedia` stream next to
  the SDK's and records it with `MediaRecorder`. The audio is kept as an
  in-memory `Blob` URL only. It is freed on Start over, on mode change and
  when the page closes.
- Ayah boundaries come from the judge's word timings (`firstMs`/`lastMs`
  from the SDK, on the same take clock), padded by 0.4 s. When a timing is
  missing, the time the word result arrived is used instead.
- `use-simulated-playback.ts` is replaced by a real `<audio>` player with
  the same shape (`target`, `positionSeconds`, `toggle`, `stop`), so the
  session report UI barely changes.
- Privacy page and FAQ: one sentence saying the recording stays in this tab
  and is deleted when you leave. New `en.json` keys go in first.

### B. Highlight the word being recited

- New data: per-word timings for one reciter (Mishari Al-Afasy, murattal),
  from quran.com's public audio API.
- They are snapshotted at build time by a new `pnpm data:timings` script into
  `public/quran/timings/{surah}.json`. That is the same pattern as the
  Arabic and translations data: static, CDN-cached, offline-capable and with
  no runtime third-party API.
- A new port `RecitationTimingReader`, a static-file adapter, and one line in
  `services.ts` (ADR 0001).
- `AyahAudioProvider` exposes `currentWord` (ayah key + word index). A
  `requestAnimationFrame` loop runs **only while audio is playing** and
  finds the word with a binary search over that ayah's segments.
- `AyahWord` gets a `isReciting` style: an accent background and underline,
  the same look as the practice cursor. Read mode shows it too.

### Decisions needed from the maintainer

1. **Licence (INVARIANT 2).** Quran.com/QuranCDN timings and Quranicaudio
   files are used by many open projects, but their terms of reuse must be
   confirmed before we snapshot them into `public/`. If they can't be
   republished, use option B1 below (fetch at runtime, no copy).
2. **Audio file source.** The timings are measured against quran.com's own
   recordings. Our EveryAyah Alafasy files may be a different edit. Task 3.1
   is a spike that checks the alignment:
   - If they match, keep EveryAyah.
   - If not, play quran.com's per-verse or chapter files for the reciter
     that has timings.

## Options compared

### A. Voice recording

| | A1. Own `MediaRecorder` beside the SDK (**recommended**) | A2. Ask the SDK to return audio | A3. A1 + keep takes in IndexedDB |
| --- | --- | --- | --- |
| Works today | Yes | Needs an upstream SDK change | Yes |
| Latency | Instant (local Blob) | Instant | Instant |
| Bundle | ~2 KB, lazy | ~0 | ~4 KB |
| Privacy | In memory, this tab only | Same | On disk; policy and "delete my recordings" UI needed |
| Risk | Two mic streams. Fine on Chrome, Firefox and Safari ≥ 14.5; tested on iOS in task 2.4 | Blocked on a third party | More storage and policy work |

### B. Word timings

| | B1. Fetch quran.com API at play time | B2. Snapshot timings to static JSON (**recommended**) | B3. Estimate from word length |
| --- | --- | --- | --- |
| Accuracy | Real | Real | Wrong on long madd and waqf. Misleading on Quran content, rejected |
| Latency on ▶ | +1 API round trip (~150–400 ms) | +1 CDN hit (~5–15 KB per surah, cached) | None |
| Offline | No | Yes (service worker) | Yes |
| Running cost / risk | Depends on a third-party API at runtime | None after build | None |
| Size | 0 in repo | ~1.5 MB across 114 files; one file per play | 0 |
| Cacheability | Their headers | Ours (`/quran/*`: 1 day / 1 week SWR) | n/a |

Both A and B are client-only and add no RTL concerns: words are already
rendered in order, `dir="rtl"`.

## Out of scope

- Keeping recordings across reloads, downloading them or sharing them (A3).
- Letter-level colouring. The judge reports per word, not per letter.
- A reciter picker. Only one timed reciter at first, and the port allows
  more later.
- Scrolling to follow the highlighted word (possible follow-up).
