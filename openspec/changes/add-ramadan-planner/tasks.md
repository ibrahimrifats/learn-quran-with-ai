## 1. Data
- [x] 1.1 `scripts/build-mushaf-pages.ts` → `public/quran/mushaf/madani.json` (+ test: 604 pages, every ayah mapped, juz starts match `lib/search/juz.ts`)

## 2. Plan logic (`lib/ramadan/`, pure + tests)
- [x] 2.1 Plan maths: total, days, daily target, expected finish, time estimate
- [x] 2.2 Day ranges with juz/hizb snapping; sessions by prayer
- [x] 2.3 Progress as a union of page ranges; catch-up and last-ten options
- [x] 2.4 Storage: plan and events on the device (versioned, validated)

## 3. Screens (from the canvas designs)
- [x] 3.1 Welcome and target; Your plan
- [x] 3.2 Today (mobile, tablet, desktop); Schedule
- [x] 3.3 Saved verses (bookmarks collection, note, tags, search)
- [x] 3.4 Catch-up and Last ten nights sheets
- [x] 3.5 Home card; reader progress bar and page tracking

## 4. Review
- [ ] 4.1 en.json copy review (no shame language); privacy page if anything new is stored
- [ ] 4.2 Bundle/static checks; ADR if storage model is new

## Not done in v1 (follow-ups)
- [ ] Editable per-session page counts (today: automatic split only)
- [ ] Listen starts playback at the first unread ayah (today: opens the reader there)
- [ ] Time estimate from the reader's own pace (today: 2 min/page, labelled estimate)
- [ ] Translations of the new UI text (other languages fall back to English)
