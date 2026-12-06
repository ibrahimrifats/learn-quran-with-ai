## 1. Activity data (on the device)

- [x] 1.1 `lib/activity/activity-log.ts`: day records, `addTime`, `addAyat`, goal, clear, pruning to 371 days (pure functions)
- [x] 1.2 `lib/activity/activity-stats.ts`: current and longest streak, last days, month totals, calendar shade
- [x] 1.3 `lib/activity/activity-store.ts`: `noor-activity` via `createLocalJsonStore`, with validation
- [x] 1.4 Tests: merging, pruning, ayat once a day, streak gaps, DST, corrupt data

## 2. Tracking

- [x] 2.1 `use-activity-tracker.ts`: 15 s ticks while visible and active in the last 60 s (or audio/mic on); read vs practice by reader mode
- [x] 2.2 Count distinct ayat from the existing last-read observer
- [x] 2.3 Call it once from `reader-screen.tsx`

## 3. Dashboard UI

- [x] 3.1 `components/dashboard/`: today card (goal ring), stat tiles, week bars, calendar, recent activity; SVG/CSS only
- [x] 3.2 `app/[locale]/dashboard/page.tsx` (static shell, client-filled, noindex), route in `site-navigation.ts`
- [x] 3.3 "My dashboard" item in the profile (avatar) menu
- [x] 3.4 Daily goal and Clear activity history on the dashboard page
- [x] 3.5 Strings in `en.json`; privacy text (date already 2026-12-06)

## 4. Verify

- [x] 4.1 Type check, lint and tests
- [ ] 4.2 Screenshots at phone, tablet and desktop, day and night, LTR and RTL
- [ ] 4.3 `pnpm build`: routes stay `○`/`◐`; home first-load JS unchanged
- [ ] 4.4 Translate new strings into the other 55 languages
- [ ] 4.5 Create the GitHub issue and link it in the proposal
