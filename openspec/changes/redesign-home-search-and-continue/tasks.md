## 1. Calm day hero

- [x] 1.1 `--hero-tint` (day) and the `hero-veil` utility in `globals.css`
- [x] 1.2 Blend the day video onto the tint (`mix-blend-multiply`, `isolate`); night unchanged

## 2. Continue reading

- [x] 2.1 Pastel tokens per theme, plus the `pastel-surface` and `pastel-chip` utilities (no SVG noise)
- [x] 2.2 `components/home/continue-reading/` card and progress bar, with phone, tablet and desktop grid areas in `layout-classes.ts`
- [x] 2.3 `home.progress` string; the percentage comes from `Intl.NumberFormat`

## 3. Search

- [x] 3.1 `lib/search/`: query parser (`s:a`, numbers, juz, local digits), juz table, ranking, match highlight
- [x] 3.2 Recent searches store, on the device only; privacy policy and its date updated
- [x] 3.3 `AyahPreviewReader` port, static adapter, and wiring in `client-services.ts`
- [x] 3.4 `components/search/`: box, phone sheet, desktop dropdown, results, ayah card, empty and no-results states, keyboard hints
- [x] 3.5 Replace the plain filter input in `SurahBrowser` (home and `/surah`)
- [x] 3.6 Tests: parser, juz table (cross-checked against the surah index), search, highlight, recent searches

## 4. Verify

- [x] 4.1 Type check, lint and tests
- [x] 4.2 Screenshots at phone, tablet and desktop widths, day and night
- [ ] 4.3 `pnpm build`: `/[locale]` and `/[locale]/surah` stay `○`/`◐`; compare home first-load JS with the 6 KB budget
- [ ] 4.4 Translate the new `search.*` and `home.progress` strings into the other 55 languages (they show English until then)
- [ ] 4.5 Create the GitHub issue and link it in the proposal
