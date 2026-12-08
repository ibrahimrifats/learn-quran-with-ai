# Ramadan Khatm Planner: product and build spec

The designs are on the canvas page **Ramadan Khatm planner**: 8 mobile screens, 2 tablet screens and 1 desktop screen.

## Flow

1. **Entry:** a Ramadan card on Home from about 4 weeks before Ramadan ("Ramadan is almost here"). After setup it becomes the Today card.
2. **Welcome and target** (mobile 1, tablet setup): 1, 2, 3 or 4 Khatms, or Custom. Each option shows its daily amount before the user commits. 1 Khatm is labelled "Gentle start". Nothing is pre-selected for a new user, and the screen says the target can change any time.
3. **Your plan** (mobile 2): the summary (daily pages, juz, time, total, expected finish), the daily amount in pages, juz or a custom unit, the number of days, optional sessions split by prayer, and reminders.
4. **Today** (mobile 3, tablet and desktop dashboards): today's ring, pages left, current juz, Continue / Read with AI / Listen, today's sessions, Khatm progress and the Saved Verses entry.
5. **Schedule** (mobile 4): one row per day with its juz range and status. A banner appears when the last ten nights start.
6. **Saved verses** (mobile 5), and **save from the reader** (mobile 6).
7. **Last ten nights** (mobile 7) and **catch-up** (mobile 8) sheets.

## How the plan is calculated

- **Total** = target × the page count of the user's Mushaf (Madani 604 by default; always read it from the selected edition, never hard-code it).
- **Days** = the days left in Ramadan from the start date. Assume 30. If the moon sighting makes it 29, the last day's pages are spread over the remaining days automatically.
- **Daily target** = ceil(pages left ÷ days left), **recalculated every morning**. Falling behind then quietly raises future days by a little instead of piling up debt. Show "about N pages".
- **Daily ranges:** cut by page, then snap each day's end to the nearest juz or hizb boundary when it's within 2 pages, so days end at natural stopping points ("Day 22 · Juz 13–14").
- **Time estimate:** the user's own median seconds per page from reading history. With no history, use 2 minutes per page and label it "estimate".
- **Expected finish** = the date the remaining pages run out at the current daily target.
- **Sessions:** the daily target split across the chosen prayers, rounded to whole pages, with any remainder on the first session. Users can edit each session. Totals always add up to the daily target.

## Missed days: support, never shame

- Show the catch-up sheet at most once a day, the first time the app opens after a day with less than 50% read. The heading is "Yesterday's reading is waiting". No red, no streak-loss language, no badges.
- Options: **Spread it** over the remaining days (default), **Add a catch-up session today**, **Move my finish date**, or **Skip it** (lower the target).
- "Not now" keeps the plan as it is. The morning recalculation spreads the gap anyway.

## Last ten nights

- On night 21 (or whenever the user opens the app during the last ten), show a one-time sheet with the pages left, days left and pages a day.
- Options: **Keep my plan**, **Finish by the 27th night**, **A lighter pace** (may finish after Ramadan, and says so), **Change my target**. Each option shows its real numbers.

## Read with AI / Listen

- Every day's assignment opens the **existing reader** at the user's position within today's range. The reader shows a slim "Today: 25 of 40 pages" bar.
- Read with AI uses the existing recitation and pronunciation feedback for the same range. Listen plays the selected reciter from the first unread ayah.
- Progress is recorded from the reader (pages actually reached), not from a manual checkbox. The session checkmarks fill in by themselves as pages are read.

## Saved verses

- Save from the ayah menu in the reader: a whole ayah, or a selected span where the text data supports word positions.
- Store **references, not copied text**: `{surah, ayahStart, ayahEnd, wordStart?, wordEnd?, mushafEdition}`. Render the text from the Quran data, so it is never altered.
- Fields: note (plain text), tags (multiple; defaults Dua, Reflect, Mercy, Last ten), createdAt, ramadanYear.
- **Collection:** "Ramadan Saved Verses 1448", a filtered view of the existing bookmarks (`collection = ramadan-1448`), not a separate store.
- **Search:** note text, tags, surah name, and translation text.
- **Actions:** open in the reader, edit the note or tags, share as a verse card (uses the card editor), remove (with undo).

## Data and sync

- `RamadanPlan {id, year: 1448, target, unit, mushafEdition, startDate, days, sessions[], reminders, createdAt, updatedAt}`
- `ReadingEvent {id (uuid created on the device), planId, fromPage, toPage, source: reader|ai|listen, at, deviceId}`. Progress = the union of page ranges, so reading the same pages twice, or on two devices, **never double-counts**.
- **Offline first:** write events locally (IndexedDB on web, SQLite in the apps) and sync when online. The server is idempotent on the event id. Merge by page-range union. For plan edits, the newest `updatedAt` wins.
- Reuse the existing reader, AI recitation, bookmarks and progress. **No second copy of the Quran text.**

## Accessibility and platforms

- Every control is at least 44 pt. The progress ring has a text label ("25 of 40 pages read today"). Colour is never the only signal (checks, labels).
- Dynamic Type: the summary numbers wrap rather than truncate. RTL is respected for all Arabic text.
- **Mobile:** a tab bar (Today, Schedule, Saved, Plan). **Tablet:** a split view with a sidebar, or setup as two panes with a live summary. **Desktop:** sidebar, plus Today, Progress & Schedule and Saved Verses columns.
- **Dates:** Ramadan 1448 is expected to begin about 8 Feb 2027, subject to moon sighting. Let users confirm or adjust the start date in their region.
