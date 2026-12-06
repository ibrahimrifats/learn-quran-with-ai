## Why

Readers have no way to see their own habit: how long they read today, how
many days in a row they came back, or what they did this week. The
maintainer asked for a dashboard with **minutes read today**, a **current
streak**, **time spent**, and **activity**. Everything is stored **on the
device only** (localStorage), never in the database.

GitHub issue: _to be created on approval_ (link here).

Maintainer decisions (2026-12-06): the dashboard is **its own page only**,
opened from a **"My dashboard"** item in the profile (avatar) menu. Nothing
is added to Home. B1 (active time only). Extras in v1: daily goal, activity
calendar, recent activity, clear history. The sections "Home" and A below
are superseded by this.

**Goals (measurable):**

1. **Nothing leaves the device.** No new network request, table or cookie.
   The privacy page lists the new local data in the same change (INVARIANT 4).
2. **Pages stay static.** `pnpm build` shows `/[locale]`, `/[locale]/dashboard`
   and the surah route as `○`/`◐` (INVARIANT 6). The numbers are filled in
   on the client from localStorage, as Continue reading is today.
3. **Cheap tracking.** At most one localStorage write every 15 s while
   reading, none while idle or in a background tab. Stored data stays under
   **40 KB** after a year of daily use.
4. **Bundle:** home first-load JS grows by at most **3 KB** gzip. The full
   dashboard code loads only on `/progress`. No chart library: charts are
   plain SVG/CSS.
5. **Honest numbers.** Time counts only while the page is visible *and* the
   reader did something (scroll, tap, key, audio playing, mic on) in the last
   60 s. A tab left open overnight adds nothing.
6. **Accessible and RTL.** Every chart has a text equivalent for screen
   readers; layout uses logical CSS; all strings in `en.json` first
   (INVARIANT 10).

## What changes

| Area | Change |
| --- | --- |
| Tracking | A small client hook on the surah page records active reading time, practice time (Read with AI / Memorize), distinct ayat read and the surahs opened, per local calendar day. |
| Storage | One key, `noor.activity.v1`, through the existing `createLocalJsonStore`. Days older than 371 (53 weeks) are dropped; past days keep counts only. |
| Home | A compact **Today** card under Continue reading: minutes today against a daily goal (ring), and the current streak. Taps open the dashboard. |
| `/dashboard` page | The full dashboard (see below). Linked from the Home card and the side navigation. |
| Settings | Daily goal (5 / 10 / 15 / 30 min) and **Clear activity history**. |
| Privacy | One sentence added to "Without an account". |

### Dashboard contents

- **Today:** minutes read, goal ring, ayat read, practice minutes.
- **Streak:** current streak and longest streak (a day counts with ≥ 1 min of reading or practice).
- **Time spent:** this week (7-day bar chart), this month, all time.
- **Activity calendar:** last 12 weeks as a heatmap (phones), 53 weeks on wide screens.
- **Recent activity:** the last 10 entries, e.g. "Read Al-Kahf · 12 min", "Practised Al-Fatihah with AI · 6 min", newest first.

Practice is shown as **time and sessions only**, never as a score or a
judgement of the recitation (AGENTS.md, Quran Lab rules). Wording stays
encouraging and never sounds like a religious ruling.

Not in scope: syncing across devices, server storage, notifications or
reminders, badges/achievements, leaderboards.

## Decisions for the maintainer

Recommendation first in each.

### A. Where the dashboard lives

1. **A `/dashboard` page plus a small Today card on Home (recommended).**
   Home stays light (one card); the full view has room to breathe. The tab
   bar keeps its 4 tabs.
2. A fifth tab, "Progress". Most visible, but phones get a crowded tab bar.
3. Everything on Home. No new page, but Home gets long and heavier to load.

### B. What counts as "reading time"

1. **Active time on surah pages (recommended):** visible tab + any
   interaction or audio/mic in the last 60 s, counted in 15 s steps.
2. Any time a surah page is open. Simpler, but inflated by idle tabs.

### C. Charts

1. **Hand-written SVG/CSS (recommended).** About 2 KB, themed by the
   existing tokens, works in dark mode and RTL.
2. A chart library (e.g. Recharts, ~100 KB). Faster to build, too heavy
   for this app's budget.

## Impact

- **New files:** `lib/activity/` (pure functions: record, streak, totals,
  pruning; the store; tests), `components/reader/hooks/use-activity-tracker.ts`,
  `components/dashboard/` (today card, streak, week bars, heatmap, recent
  list), `app/[locale]/dashboard/page.tsx`.
- **Changed files:** `reader-screen.tsx` (one hook call), home page (Today
  card), `site-navigation.ts` (route), side navigation, settings page,
  `en.json`, privacy text, `layout-classes.ts`.
- **Complexity:** recording is O(1) per tick; streak and totals are O(days)
  with days ≤ 371.
- **Tests:** active-time rules (idle, hidden tab, midnight crossing), streak
  across gaps and time zones/DST, pruning, corrupt-storage fallback.
