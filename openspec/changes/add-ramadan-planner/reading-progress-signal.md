# Silent Reading Progress Signal (Design Note)

## Problem
Readers often scroll silently without using "Read with AI". Recording whichever ayah sits at the top of the screen after 1 second caused fast scrolling to count as reading, and stopped mid-screen readers from getting an exact resume point.

## Rule (on-device only, no new permissions)
An ayah counts as read when **any** of these happens:

1. **Dwell in the reading zone (`reading-dwell.ts`):** the ayah stays inside the middle band of the viewport (`rootMargin: "-15% 0px -30% 0px"`) for at least `max(1.5 s, words × 0.35 s)` (scaled gently by Arabic font size, capped at 15 s).
2. **Active & visible only:** dwell time pauses whenever `document.hidden` is true or the reader has not interacted for 60 seconds, then resumes without losing banked dwell time.
3. **Recitation audio completion:** when an ayah's recitation finishes playing (`ayah-audio-context.tsx`), that ayah counts as read (`source: "listen"` for the Ramadan plan).
4. **Explicit control:** the ayah ⋮ menu includes **Mark read up to here** so the reader can always set their exact spot, and reopening a surah shows a quiet **Continue from X:Y?** prompt with one-tap jump.

## What this signal intentionally cannot know
- Without a camera or eye tracking (which violates Noor's privacy-by-default invariant), the browser cannot know which exact word the reader's eyes are on when multiple short ayat are visible at once.
- Fast skimmers who read faster than 0.35 s/word can always use **Mark read up to here**.
- Everything stays in localStorage on the device; no new data leaves the browser.
