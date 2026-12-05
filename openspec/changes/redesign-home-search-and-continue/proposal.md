## Why

The day-mode home page is tiring to look at. The hero is near-white
(`#fdfdfd`) on a `#f2f2f7` page with full-strength overlays, so the top of
the page glares. The maintainer wants it to feel calm, like the reference
screenshot they shared (a soft tinted band, a quiet page). No text or
styling is copied from that site.

The maintainer also supplied two new designs:

- **Continue reading** for phone, tablet and desktop (light):
  `Continue reading · {Mobile,Tablet,Desktop} · Light-html.zip`. It adds a
  book icon, the surah's English meaning and place, the Arabic name, and a
  reading-progress bar ("Ayah 16 of 286 · 6%").
- **Search** (`noor-search-ui.zip`): a focused state with filter chips
  (All, Surahs, Ayah, Juz), recent searches, suggestions and a
  "jump to an ayah" tip. Results are grouped and the match is highlighted.
  Typing `2:255` shows an ayah card with Read ayah and Tafseer buttons.
  Typing a number also finds its juz. There is a no-results state, and on
  desktop a dropdown that works with ↑ ↓ ↵ esc.

GitHub issue: _to be created on approval_ (link here).

Maintainer decisions (2026-12-06): A1, B1, C1 and D1 below, the
recommended option for each.

One change during implementation: search uses native links and buttons
moved with ↑ ↓ (roving focus), not an ARIA combobox and listbox. The panel
mixes headings, chips and two-button cards, which a `listbox` may not
contain. Real links keep Enter, middle-click and screen-reader link lists
working with no extra ARIA.

**Goals (measurable):**

1. **Calm day mode.** No large area of the day-mode home is brighter than
   `#f6f7f9`. Every text pair keeps contrast ≥ 4.5:1. Dark mode is unchanged.
2. **Pages stay static.** `pnpm build` still shows `/[locale]` as `○`/`◐`
   (INVARIANT 6). The new Continue-reading card is server-rendered with the
   first-visit content and filled in from `localStorage` on the device, as
   it is today.
3. **Bundle:** the home page's first-load JS grows by at most **6 KB**
   gzip. Search runs on the 114 surahs that are already on the page, plus a
   30-row juz table of under 1 KB.
4. **Search speed:** results update in under 16 ms per keystroke on a
   mid-range phone (O(114 + 30) string checks, as today).
5. **Accessibility:** search can be used with the keyboard alone (↑ ↓ ↵
   esc). Every tap target is ≥ 44 px, and every state is announced to
   screen readers (result count, ayah preview).
6. **i18n:** every new string goes in `en.json` first, and the layout uses
   logical CSS so RTL works (INVARIANT 10).

## What changes

| Area | Change |
| --- | --- |
| Day hero | A soft tinted band instead of glare. The video stays, see decision D. |
| Continue reading | New card, with the three layouts from the design (phone stacked, tablet two columns, desktop one row), a progress bar and the Arabic name. A dark-mode version uses the same structure. |
| Search | A search panel replaces the plain filter input on home and on `/surah`, with focus, results, ayah, juz and no-results states, plus recent searches. |
| Data | A static juz-start table (30 rows, from a verified source: quran.com's juz endpoint, see INVARIANT 2), and a recent-searches store kept on the device only. |

Not in scope: full-text search of translations, a `/search` route, and any
change to the reader.

## Decisions for the maintainer

Each decision lists the options; the recommendation comes first.

### A. Colours of the new designs

The designs use their own teal palette (`#0A5767`, `#0F2A2E`, pastel
gradients and an SVG noise layer).

1. **Map them onto the existing tokens (recommended).** Use `--accent`,
   `--text`, `--muted` and `--tint`, plus one new `--pastel-*` gradient
   token per theme. You get one palette, dark mode for free, and contrast
   that is already checked. The noise layer is dropped: an `feTurbulence`
   filter is re-rendered on every paint and costs a lot on low-end phones.
   The visual difference is very small.
2. Add the design's colours as new tokens. The match is pixel-exact, but
   the site would have two accent colours, and every dark value would need
   designing by hand.

### B. The ayah card when someone types `2:255`

1. **Fetch that surah's Arabic text and translation when needed
   (recommended).** These are the static `public/quran/…/{n}.json` files,
   23–28 KB gzip each for Al-Baqarah (the largest), and much less for most
   surahs. The fetch waits until typing pauses for 250 ms. It goes through
   a new client port (INVARIANT 9), and the files are cached by the
   browser and the service worker.
2. A card with the reference only (no Arabic preview). It downloads
   nothing, but the screen is less helpful than the design.
3. A new per-ayah API route. This is the smallest payload, but every
   lookup reaches the server instead of a static file.

### C. Where search lives

1. **In place (recommended).** On phones, the existing input opens a
   full-screen search sheet with Cancel (the design's phone screens). On
   tablet and desktop it opens a dropdown under the input (the design's
   desktop screen). The URL doesn't change, so pages stay static.
2. A `/search` page. It can be linked to, but it is one more route,
   another page load, and it doesn't match the desktop dropdown design.

### D. The calm day hero

1. **Keep the video and blend it with `mix-blend-mode: multiply` over a
   soft tint (recommended).** The video's white background takes on the
   tint, and the teal figure stays. This adds no download, the GPU does
   the compositing, and dark mode is unchanged. The overlays are softened
   to match.
2. Replace the day video with a static tinted band, like the reference.
   This is the calmest and saves 1.6 MB, but the motion that sets Noor
   apart is lost.

## Impact

- **New files:** `components/home/continue-reading/` (card and progress
  bar), `components/search/` (panel, rows, ayah card, states),
  `lib/search/` (query parsing: name / number / `s:a`, juz lookup, tests),
  `lib/search/recent-searches.ts` (`createLocalJsonStore`), and a client
  `AyahPreviewReader` port and adapter.
- **Changed files:** `hero-section.tsx`, `surah-browser.tsx`,
  `layout-classes.ts`, `globals.css` (pastel token), `en.json`.
- **Privacy:** recent searches stay in `localStorage` and never leave the
  device. If the privacy page lists what is stored on the device, it gets
  updated in the same change (INVARIANT 4).
- **Tests:** query parser (`2:255`, `2 255`, `18`, `juz 30`, Arabic names,
  out-of-range values), juz lookup, the recent-searches store (cap of 8,
  de-duplication), and keyboard navigation of the combobox.
