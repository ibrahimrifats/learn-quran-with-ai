## 1. Setup and spikes (no app code)

- [ ] 1.1 Create the GitHub issue and link it in `proposal.md`. `gh` is not signed in on the dev machine.
- [x] 1.2 **Licence and source spike** (decisions 1–2):
  - For Madani, list the source of the 1421 page fonts and line layouts, and their reuse terms.
  - For IndoPak, list the 15-line editions available with layout, text and font, and their reuse terms.
  - Write the findings into `proposal.md`, and get the maintainer's choice of edition and their licence approval.
  - **Stop here if either source can't be republished.**
- [x] 1.3 **Size spike:** measure the Madani page font sizes (min, median and max of 604), the IndoPak font size, and the layout JSON per page. Confirm the per-page goals (≤ 120 KB Madani, ≤ 15 KB IndoPak after the first page), or plan subsetting.

## 2. Data

- [x] 2.1 Add `src/types/mushaf.ts` and the `MushafReader` port in `data/ports/`. `make check` passes.
- [x] 2.2 Add the `scripts/build-mushaf.ts` (`pnpm data:mushaf`) script. It writes `public/quran/mushaf/{madani,indopak}/` (`index.json`, `pages/{n}.json`, `fonts/`) with the source and licence in `index.json`. Its validation stops the build on:
  - a missing or duplicate ayah;
  - a wrong line count;
  - a Madani word count that doesn't match `arabic/{surah}.json`.

  `make check` passes.
- [x] 2.3 Add the server adapter (`"use cache"`, page-number allowlist) and the browser adapter (fetch and `Map`). Tests cover an out-of-range page → `null`, a bad mushaf id, and index lookups. Add one line each in `services.ts` and `client-services.ts`. `make check` passes.
- [ ] 2.4 Add a pure `lib/mushaf/word-match.ts` that maps mushaf words to timing word positions. Tests cover 1:1–1:7, 2:255 and 112 in both mushafs; words that don't match get no highlight. `make check` passes.

## 3. Mushaf page

- [x] 3.1 Add the route `app/[locale]/mushaf/[mushaf]/[page]/page.tsx`, with `generateStaticParams` for page 1, `notFound`, metadata with `noindex` and a canonical link to the reader, and `loading.tsx` using the same skeleton. Lines are server-rendered. `make check` passes.
- [x] 3.2 Add `components/mushaf/`:
  - the page, line and word components;
  - the Madani font gate (`FontFace` and `document.fonts.load`, 3 s timeout with retry);
  - the IndoPak font, loaded once;
  - the size entry in `layout-classes.ts`.

  `make check` passes.
- [x] 3.3 Add flipping: buttons, swipe, RTL keyboard order and `LocaleLink`, plus idle preload of the neighbouring pages (layout and font). Pure page-range logic gets tests. `make check` passes.
- [x] 3.4 Accessibility: add visually hidden Unicode text per ayah, a `copy` handler that turns glyphs into Unicode, and `lang="ar"`. Unit-test the copy mapping. `make check` passes.
- [ ] 3.5 (done: header with surah, juz and page; "Read with translation". Still to do: Tafseer, Play, word highlight) Add the ayah menu (Read with translation, Tafseer, Play) and audio with word highlight via `AyahAudioProvider` and task 2.4. Add the header (surah, juz, page). `make check` passes.

## 4. Reader and settings

- [ ] 4.1 (done: setting, locale default, Settings sheet, `en.json`. Still to do: WebP previews, other languages) Add `readerSettings.mushaf` with the locale-based default (pure function, tested), and the Settings › Reading "Mushaf type" sheet with lazy WebP previews. Add the `en.json` keys, then the other languages through `add-ui-language`. `make check` passes.
- [x] 4.2 Add "Open in mushaf" to the ayah menu and the reader top bar. It looks up `ayahPage` and opens `#s:a` with a brief highlight. `make check` passes.

## 5. Offline

- [ ] 5.1 Add `mushafUrls()` to `pack-urls.ts` (tested), "Download mushaf" in Settings › Offline with the size shown first, and the `sw.js` `DATA_PATTERNS` entry, kept in step with `service-worker-sync.test.ts`. `make check` passes.

## 6. Verify against the goals

- [ ] 6.1 Compare against print: Madani pages 1, 2, 50, 293, 582 and 604, and the matching IndoPak pages, word for word and line for line. The maintainer signs off.
- [x] 6.2 Run `make build`. Check that the surah route's first-load JS is unchanged and that the mushaf route is `○`/`◐`.
- [ ] 6.3 Measure on a mid-range phone with Lighthouse mobile at 4G: an unopened page takes < 1 s, a neighbour flip < 100 ms, CLS is 0, and the per-page bytes are within the goals.
- [ ] 6.4 Offline check: download the Madani mushaf, go offline, and open pages 1, 300 and 604.
- [ ] 6.5 Screen reader check (TalkBack and VoiceOver) on one page of each mushaf. Check that copy gives Unicode text.
- [ ] 6.6 Write an ADR, `docs/adr/0008-mushaf-page-view.md`, covering glyph fonts vs script font, the static layout data and the licence. Then archive the change.
