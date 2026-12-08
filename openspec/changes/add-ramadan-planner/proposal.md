## Why

Ramadan 1448 starts about 8 Feb 2027. Readers want to plan one or more
khatms and keep up without guilt. The maintainer supplied the product spec
(`design/verse-cards/canvas-exports/ramadan-planner-spec.md`) and designs
(canvas "Ramadan Khatm planner": 8 mobile, 2 tablet, 1 desktop screens, in
`Tafseer Coming Soon Card.html`). Branch: `ramdan-plan`.

GitHub issue: _to be created on approval_.

Maintainer decisions (2026-12-08): **A, on-device first**; reminders show
times only (no push in v1); Mushaf pages built from quran.com.

**Goals (measurable):**

1. **Correct plan math**, unit-tested: daily target = ceil(pages left ÷ days
   left), recalculated each morning; day ranges snap to a juz/hizb end within
   2 pages; sessions always add up to the daily target; 29-day month handled.
2. **Progress never double-counts**: progress = union of page ranges reached
   in the reader (tested with overlapping and repeated ranges).
3. **No cost to other pages**: surah first-load JS grows ≤ 2 KB (the slim
   "Today: 25 of 40 pages" bar loads only when a plan exists). Planner pages
   are static (`○`/`◐`).
4. **Support, never shame**: catch-up sheet at most once a day, no red, no
   streak-loss words (copy reviewed in `en.json`).
5. **Accessible**: 44 px targets, ring has a text label, RTL for Arabic.

## What changes

| Area | Change |
| --- | --- |
| Data | `scripts/build-mushaf-pages.ts` → `public/quran/mushaf/madani.json`: for each ayah its page (1–604), juz, hizb (quran.com, same source as IndoPak). ~30 KB |
| Logic | `lib/ramadan/`: plan maths, schedule, sessions, catch-up and last-ten options, progress union. Pure, tested |
| Storage | On the device: plan + reading events (see decision 1) |
| Routes | `/[locale]/ramadan` (Today), `/ramadan/schedule`, `/ramadan/saved`, `/ramadan/plan` (setup and edit) |
| Home | "Ramadan is almost here" card from ~4 weeks before; the Today card after setup |
| Reader | Records pages reached while a plan is active; slim progress bar; opens at today's position |
| Saved verses | A filtered view of the existing bookmarks (`collection = ramadan-1448`), with note and tags; text rendered from Quran data, never copied |
| Sheets | Catch-up and Last ten nights, each option showing its real numbers |

**Out of scope (v1):** push reminders (needs a push service; v1 shows
reminder times only, see decision 3), cross-device sync (decision 1),
mushaf editions other than Madani 604, word-span saves.

## Options

| | A. On-device first (recommended) | B. Supabase sync from day one |
| --- | --- | --- |
| Works offline / signed out | Yes | Needs sign-in for sync |
| Privacy | Nothing leaves the device | New tables, RLS, privacy page update |
| Cost | None | Writes per reading event × readers |
| Later sync | Events already have uuids and page ranges, so adding sync is additive | — |
