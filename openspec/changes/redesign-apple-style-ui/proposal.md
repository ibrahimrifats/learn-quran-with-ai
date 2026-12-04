## Why

The maintainer supplied a new design, `apps/web/public/Noor Apple-style UI redesign.html`:
27 iPhone screens (390 × 844) in an iOS style, in dark and light. It has
system colours, a bottom tab bar, grouped lists, segmented controls and
pill buttons. Today's UI uses a different palette, a top header with a
footer, a hero, a table-style surah list and a glass/orb look. The app should
follow the new design everywhere, **without losing any existing feature**.
The design leaves many of them out.

GitHub issue: _to be created on approval_ (link here).

Maintainer decisions (2026-12-04):

- **Scope:** restyle every existing screen, and add the new features that
  need no new data source. The screens that need a morphology dataset or
  lesson content come later, each with its own spec.
- **Wide screens:** tablet and desktop follow the maintainer's iPad design,
  `apps/web/public/Noor Apple-style UI redesign (1).html` (added
  2026-12-04). It has a left sidebar nav, a 2-column surah grid, and a reader
  with an icon rail, a surah aside and a 720 px reading column.
- **Colours:** the design's palette replaces the current one. The Quran font
  stays.
- **Offline banner:** the design's "Offline · Reading works. AI and Memorize
  need internet." line is **not** built. The `useOffline` banner was removed
  on 2026-12-04 because it reported "offline" while online and blocked the
  app.

**Goals (measurable):**

1. **No feature lost.** Every item on the feature checklist (design.md §5)
   still works after the change. It is checked by hand and by the existing
   tests.
2. **Pages stay static.** `pnpm build` shows `/[locale]`, `/[locale]/surah`
   and `/[locale]/surah/[slug]` as `○`/`◐`, never `ƒ` (INVARIANT 6).
3. **Bundle:** the surah page's first-load JS grows by at most **8 KB** gzip.
   The tab bar, Saved and Continue reading are small client islands.
4. **Accessibility:** every tap target is ≥ 44 × 44 px. Text contrast is
   ≥ 4.5:1 in both themes; the design's values were checked (§2). Lighthouse
   accessibility is ≥ 95 on home and the reader.
5. **RTL:** all 56 UI languages lay out correctly in RTL (ar, ur, fa, ps,
   ckb, ug). The tab bar order mirrors and chevrons flip.

## What Changes

### Restyle (all existing screens)

- **Design tokens:** the colour, radius and type tokens in `globals.css` are
  replaced with the design's iOS palette: dark `#000 / #1C1C1E / #4CD7A6`
  and light `#F2F2F7 / #FFF / #00704E`. The system font stack goes first and
  Inter is the fallback. Amiri Quran stays for Quran text. The glass, orb and
  gradient utilities are retired once nothing uses them.
- **App shell:** a new bottom **tab bar** on phones (Read · Practice · Saved ·
  Settings; see decision 1 for Learn). From tablet up it becomes a left
  sidebar nav, and an icon rail inside the reader (design.md §3). The large site header, mobile menu and footer are replaced. Every
  link they held moves to the Settings tab's "More" group or stays in the
  footer on desktop (design.md §5).
- **Home:** large "Quran" title, language button, search field, a
  **Continue reading** card (Resume / Read with AI), a segmented
  All/Meccan/Medinan filter and a grouped surah list. The hero text is kept
  as a short Welcome block, because it matters for SEO.
- **Reader:** compact header (back, surah name, meta, **Aa** settings) and a
  segmented Read / Read with AI / Memorize control. Ayat sit on cards with
  Play, Tafsir (expands inline), Bookmark and a **⋯ ayah options sheet**. The
  mic dock becomes the "Practise by recitation" pill. List and Flow views,
  the surah sidebar, the session panel, word sync, voice replay, peek/hide,
  and the settings and tafseer sheets all stay.
- **Practice screens:** listening legend, session report (score, tiles,
  words to practise, Hear your voice) and Memorize, restyled to the design.
- **Other pages:** tafseer, FAQ, privacy, juz, support, login, 404 and the
  admin dashboard get the new tokens and grouped-list style.

### New, no new data needed

- **Saved:** a bookmark on each ayah, and a **Saved** tab that lists them.
  Bookmarks are stored on the device (`localStorage`) only.
- **Continue reading:** the last ayah read is remembered on the device and
  shown on the home card.
- **Practice tab:** a hub with Read with AI and Memorize entry points, plus
  a "progress" placeholder (design 008).
- **Settings tab:** a page that gathers language, appearance, the reader text
  settings and the More links (design 010). The language list is its own
  screen (design 024).
- **Ayah options sheet:** Bookmark, Repeat this ayah, Memorize this ayah,
  Copy, Share and Report a text issue (design 025). The existing actions move
  into it.

## Options compared

| | A. Re-theme tokens + restyle components in place (**recommended**) | B. New parallel component set behind a flag, swapped screen by screen | C. Port the design HTML (inline styles) directly |
| --- | --- | --- | --- |
| Latency / bundle | ±0: same components, new classes | Two UIs ship until the switch, +30–60 KB | Large inline styles, no CSS reuse |
| Cacheability | Unchanged (static pages) | Unchanged | Unchanged |
| Maintenance | One UI; tokens make later tweaks one-line | Double work, dead code to remove | Unmaintainable, no tokens |
| i18n / RTL | Logical classes kept | Same as A | Design uses physical `left/right` and hard-coded English; would break RTL |
| Feature safety | Each step keeps the current logic; only markup and classes change | Safe but slow | High risk: the design omits many features |
| Running cost | 0 | 0 | 0 |

**Recommendation: A**, in small steps with `make check` after each:
tokens, then shell, then each screen.

For **bookmarks and continue reading**, `localStorage` (recommended) is
compared with a Supabase table in design.md §4. It is free at any scale,
works offline and signed out, and adds no privacy-policy data.

## Maintainer decisions

- **Approved** on 2026-12-04: build in steps.
- **Learn tab:** shown, with all five items as in the design. Its page uses
  the design's layout with a "coming soon" note until verified grammar data
  exists.
- **Ayah actions:** flat rows rather than cards. Play, Tafseer, Grammar and
  ⋮ sit right under the translation. Grammar shows "coming soon" for now.
- **Ayah number:** the ornate mark ﴿٢﴾ in gold, as in the design.
- **Tafsir in the reader:** still open (recommended: inline expand plus
  "Read full tafsir ›"). Until it is decided, the tafseer sheet stays.

## Out of scope (later, each with its own spec)

- **Grammar** word by word, **Root explorer**, **Learn Arabic** lessons and
  **Bāb** (designs 020–022, 026). They need a verified morphology dataset
  (INVARIANT 2) and lesson content.
- **Fix this word** (design 018): the per-word teacher/voice clip and the
  "What to fix" explanation. The engine gives no explanation, and AI must not
  invent one.
- **Blog**, **Contact form**, **About**, **Terms** pages (designs 011–016).
  They need maintainer-written content or a backend. Their links stay as
  they are today.
- Practice history in the Practice tab. A placeholder only for now.
- Syncing bookmarks across devices.
