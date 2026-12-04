## 1. Setup

- [ ] 1.1 Create the GitHub issue and link it in `proposal.md`.
- [ ] 1.2 Get the maintainer's answers to decisions 1 (Learn tab) and 2 (inline tafsir).
- [ ] 1.3 Take baseline screenshots (390 px, 1280 px; dark and light) of home, the surah list, the reader in each mode, the session report, tafseer, FAQ, juz, support and login. Record the bundle sizes from `make build`.

## 2. Foundation

- [ ] 2.1 Replace the tokens in `globals.css` with the design palette (design.md §1). Add `--on-accent`, the radii and the system font stack. Remove Space Grotesk from `layout.tsx`. `make check` passes.
- [ ] 2.2 Restyle the primitives in `components/ui/` (`button`, `segmented-control`, `sheet`, `popover`, `native-select`) to the design: pills, the iOS segmented control and grouped lists. Add a `ListGroup`/`ListRow` primitive with a chevron that flips in RTL. `make check` passes.
- [ ] 2.3 Add the new UI strings to `en.json` (`tabs`, `home.continueReading`, `saved`, `practice`, `settings`, `ayahMenu` additions). `make check` passes, including the messages test.

## 3. Shell

- [ ] 3.1 Add `components/layout/tab-bar.tsx` (phones), plus the tablet/desktop sidebar nav (220 px, labelled) and the reader's 76 px icon rail (design.md §3). Use `aria-current`, safe-area padding and logical borders for RTL. Hide the tab bar during a take. `make check` passes.
- [ ] 3.2 Replace `site-header`/`mobile-menu` with the shell. Keep the desktop footer. Move every header and menu link to its new place (design.md §5). `make check` passes.

## 4. Screens

- [ ] 4.1 Home: title, language button, search, a Continue reading island, the segmented filter and the grouped surah list. Keep the Welcome block (the hero text). `/surah` gets the "All surahs" header with Surah/Juz. `make check` passes.
- [ ] 4.2 Add `lib/reader/last-read.ts` and `lib/reader/bookmarks.ts` with unit tests (versioning, a 500-item cap, corrupt JSON). `make check` passes.
- [ ] 4.3 Reader header: back, title, meta, Aa, and the segmented mode control. Move the List/Flow view and the panel/sidebar toggles into the Aa sheet. `make check` passes.
- [ ] 4.4 Ayah card: Play pill (word sync kept), inline Tafsir panel (per decision 2), Bookmark, and the ⋯ options sheet (bookmark, repeat, memorize, copy, share targets, email, report). `make check` passes.
- [ ] 4.5 Mic dock → the "Practise by recitation" pill with listening, setup-progress, error, permission and finished states. The listening legend and the Memorize screen follow the design. `make check` passes.
- [ ] 4.6 Session report: score, tiles, words to practise, Hear your voice (full + per ayah) and Practise mistakes. `make check` passes.
- [ ] 4.7 New routes `/saved`, `/practice` and `/settings` (+ the Settings › Language list). Settings holds appearance, the reader text settings, account, support, install app, feedback and the More links. `make check` passes; `make build` shows them as `○`.
- [ ] 4.8 Restyle tafseer, FAQ, privacy (+ one sentence on on-device bookmarks and history), juz, support, login, 404 and admin with the new tokens. `make check` passes.
- [ ] 4.9 Remove the unused glass, orb and gradient utilities and any dead components. `make check` passes.

## 5. Verify against the goals

- [ ] 5.1 Walk through the feature checklist (design.md §5) on 390 px and 1280 px, in both themes.
- [ ] 5.2 `make build`: home, `/surah` and `/surah/[slug]` are `○`/`◐`. Surah first-load JS is within +8 KB of the baseline.
- [ ] 5.3 Lighthouse accessibility ≥ 95 on home and the reader. Check tap targets.
- [ ] 5.4 RTL pass in Arabic and Urdu: tab order, chevrons, sheets and the segmented controls.
- [ ] 5.5 Add an ADR on the design system and on-device bookmarks. Archive the change.
