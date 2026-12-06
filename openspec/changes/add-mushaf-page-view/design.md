## Context

- **Arabic text:** the reader shows Uthmani Hafs text from
  `public/quran/arabic/{surah}.json`, drawn with Amiri Quran (`app/fonts.ts`).
  - Word positions are `text.split(/\s+/)` (`session-stats.ts`), and they
    match quran.com's positions (checked for the timings work, ADR 0007).
- **Static data:** Quran data is static JSON, read through ports and
  adapters (`translation-loader.ts`, `static-recitation-timings`).
  - `/quran/*` is served with a 1-day/1-week SWR header.
  - The service worker serves downloaded files from `DATA_CACHE`
    (`public/sw.js`, `DATA_PATTERNS`).
- **Offline downloads:** `runPack` (`lib/offline/run-pack.ts`) downloads a
  list of URLs into a cache, one at a time when idle, and can be cancelled.
- **Static pages:** surah pages read no cookies, headers or search params,
  so one URL is one HTML page for everyone (INVARIANT 6). Reader settings
  are applied in the browser.
- **INVARIANT 1:** Quran text is never edited. IndoPak text must come from a
  published source as is. Converting our Uthmani text into IndoPak in code
  would be editing it, so we must not.

## Decisions

### Data shape (`src/types/mushaf.ts`)

```ts
type MushafId = "madani" | "indopak";

interface MushafWord {
  surah: number; ayah: number; position: number;  // 1-based, as quran.com
  kind: "word" | "ayah-end";                       // the ayah-number marker is its own glyph
  glyph?: string;  // Madani: private-use code(s) for this page's font
  text?: string;   // IndoPak: the published IndoPak text of the word
}
interface MushafLine { number: number; kind: "text" | "surah-name" | "basmalah"; surah?: number; words: MushafWord[] }
interface MushafPage { mushaf: MushafId; page: number; lines: MushafLine[] }

interface MushafIndex {
  mushaf: MushafId; pageCount: number;
  surahStart: Record<number, number>;        // surah → first page
  ayahPage: Record<string, number>;          // "2:255" → page (≈ 6,236 entries, ~60 KB, ~15 KB gzipped)
  juzStart: number[]; hizbStart: number[];
  source: string;                            // attribution, shown in the page footer
}
```

`ayahPage` lives in one index file because the reader needs "which page holds
this ayah?" for any ayah. A per-surah split is the fallback if it measures
over 20 KB gzipped.

### Port and adapters (ADR 0001)

```ts
interface MushafReader {
  getIndex(mushaf: MushafId): Promise<MushafIndex>;
  getPage(mushaf: MushafId, page: number): Promise<MushafPage | null>;  // null: out of range
}
```

- **Server adapter:** reads the files through `quranDataSource`, with
  `"use cache"` and `cacheLife("max")` like `translation-loader.ts`. The page
  number is checked as an integer in 1..pageCount before it's used in a
  path.
- **Browser adapter:** fetches `${QURAN_DATA_PUBLIC_URL}/mushaf/...` and keeps
  results in a `Map` for neighbour preloading.
- **Wiring:** one line each in `services.ts` and `client-services.ts`.

### Route

- `app/[locale]/mushaf/[mushaf]/[page]/page.tsx`, a Server Component.
  - Unknown mushaf or page → `notFound()`.
  - `generateStaticParams` prerenders page 1 of each mushaf. Other pages are
    ISR on first visit, the same as surah pages.
- **Server-rendered:** the page's lines as plain HTML, so it shows before JS
  loads.
- **Client islands:** page flipping, neighbour preload and the font gate
  below. They're small and live only on this route, so the surah reader's
  JS doesn't change.
- **URL shape:** `/mushaf/madani/50`. Readable, shareable, and one cache
  entry per page.
  - Open at an ayah: `/mushaf/madani/50#2:255`. The hash is read in the
    browser, so the server HTML stays the same.

### Drawing a page

- **Madani (option A):** each page has its own font.
  - The client registers it with the `FontFace` API as `mushaf-p{n}`, from
    `/quran/mushaf/madani/fonts/p{n}.woff2`.
  - Words are `<span>`s holding their glyph codes, styled with that family.
  - **Font gate:** private-use glyphs show as boxes in any other font. So
    the page body stays `visibility: hidden` behind a same-size skeleton
    until `document.fonts.load()` resolves, with a 3 s timeout that shows an
    error and a retry. Layout doesn't shift: the 15 lines have a fixed
    height.
- **IndoPak (option B):** words are Unicode spans in one IndoPak font,
  loaded once for the whole mushaf (`font-display: block`, preloaded on
  mushaf routes only).
- **Line justification:** each line is a flex row, `justify-content:
  space-between`, `dir="rtl"`, with a fixed number of lines per page. That
  is how print and quran.com lay lines out.
  - Surah-name and basmalah lines use their own glyphs or styles from the
    layout.
- **Accessibility and copy:**
  - Each ayah group gets a visually hidden copy of its Unicode text, from
    our existing `arabic/{surah}.json`, so screen readers read the ayah
    rather than glyph codes.
  - A `copy` handler on the page replaces selected glyph codes with that
    Unicode text.
  - `lang="ar"` on the page body.
- **Sizes:** page width fits the viewport, from 320 px phones to desktop
  (`layout-classes.ts`, new `mushaf` entry). Font size follows the width
  (`clamp`), so 15 lines always fit with no horizontal scroll.

### Navigation

- **Flipping pages:**
  - Next and previous are buttons plus swipe on touch.
  - Page n+1 is on the left: the page is RTL in every UI language.
  - Keyboard: ← next, → previous (RTL order).
  - Links are `LocaleLink`s, so each page is a normal cacheable URL and
    Back works.
- **Preloading:** on idle, the layout JSON and font of n−1 and n+1 are
  fetched and the font registered, so a flip renders at once (goal
  < 100 ms).
- **From the reader:** "Open in mushaf" reads the reader's chosen mushaf
  from device settings, looks up `ayahPage`, and opens
  `/mushaf/{id}/{page}#s:a`.
  - The ayah is briefly highlighted, like `#ayah-N` in the reader.
- **From the mushaf:** tapping an ayah opens a small menu with "Read with
  translation" (the reader at `#ayah-N`), "Tafseer" and "Play".
  - Audio uses the existing `AyahAudioProvider`.
  - Word highlight during audio follows `positions`, which match the
    timings' word positions (checked in task 2.4).
- **Header:** surah name(s), juz and page number, as in print.

### Settings

- `readerSettings.mushaf: "madani" | "indopak"`, saved on the device with the
  other reader settings.
- **Default:** IndoPak for `bn`, `ur`, `hi`, `as` and `pa`; Madani for the
  rest. The default depends only on the locale, which is already part of the
  URL, so pages stay static.
- **Settings › Reading › "Mushaf type":** a bottom sheet with a small static
  preview image per mushaf (surah al-Ma'un). The images are WebP of about
  15 KB each, lazy-loaded when the sheet opens.

### Offline

- `pack-urls.ts` gets `mushafUrls(mushaf, index)`: all page JSON files plus
  fonts (Madani), or the single font (IndoPak).
- Settings › Offline shows the size first. Sizes come from the data script,
  written into `index.json`.
- `sw.js` `DATA_PATTERNS` gets `/\/quran\/mushaf\//`, so downloaded pages
  open offline. Pages that weren't downloaded are fetched as usual.
- Mushaf route HTML is cached by the normal page strategy when visited. The
  download also caches the route HTML of every page, like the surah pack.

### Data script (`pnpm data:mushaf`)

- Runs once, by a developer, like `data:timings`. The output is committed or
  synced to object storage (`pnpm data:sync`), so nothing calls a third
  party at runtime.
- It fetches each page's words, line numbers and glyph codes from the chosen
  source (task 1.1), plus the IndoPak text per word for IndoPak.
- **Validation:** the build stops if:
  - any ayah is missing from or duplicated in the index;
  - a page has the wrong line count;
  - Madani word positions don't match our `arabic/{surah}.json` word counts.
- The source name and licence go into `index.json` and the page footer.

## Risks

- **Licence:** the whole feature depends on task 1.1. If either source can't
  be republished, that mushaf is dropped. We don't proxy it.
- **Font size on low-end phones:** Madani page fonts must stay small. Task
  1.2 measured them: median 166 KB, max 221 KB. The goal is now ≤ 230 KB; fonts are not subset.
- **IndoPak text vs our word positions:** IndoPak splits some words
  differently. The mushaf page doesn't need our positions to draw. Only
  audio word highlight does, and it's turned off for words that don't
  match (task 2.4).
- **SEO:** glyph code text is meaningless to crawlers. Mushaf pages get
  `noindex`, and their canonical points to the surah reader, which already
  carries the indexable text.
