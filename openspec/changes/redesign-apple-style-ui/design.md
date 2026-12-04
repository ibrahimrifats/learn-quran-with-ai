## Context

- **Design source:** `apps/web/public/Noor Apple-style UI redesign.html` is a
  bundle. Unpacked, it holds 27 screens, each one HTML template with inline
  styles and a `{{c.*}}` palette switched by `theme: dark | light`. The
  screens are: Home (dark/light), Reader (dark/light), Welcome, All surahs,
  Read with AI, Memorize, Practice, Saved, Settings, Blog, About, FAQ,
  Contact, Privacy, Terms, Listening, Fix this word, Session report, Learn
  Arabic, Root explorer, Bāb, Tafsir, Languages, Ayah options and Grammar.
- **Current UI:** tokens in `apps/web/src/app/globals.css` (`--bg`,
  `--surface`, `--accent`, glass and orb utilities), sizes in
  `src/config/layout-classes.ts`, a header with a mobile menu, a footer, a
  hero, a 7-column surah table, and a reader with a sidebar, a session panel
  and a mic dock. The theme lives in `localStorage`, set by
  `themeInitScript`. Reader settings are `data-reader-*` attributes on
  `<html>`.
- **Routes today:** home, `/surah`, `/surah/[slug]`, `/surah/[slug]/[ayah]`,
  `/surah/[slug]/[ayah]/tafseer`, `/juz`, `/juz/[n]`, `/faq`, `/privacy`,
  `/support` (+ success/cancel), `/login`, `/admin-dashboard` and 404.
  `routes.blog/about/contact/terms` exist in `site-navigation.ts` but have no
  pages.

## Decisions

### 1. Tokens (one place)

The design's palette maps onto the existing token names, so most components
change by themselves:

| Token | Dark | Light | Design key |
| --- | --- | --- | --- |
| `--bg` | `#000000` | `#F2F2F7` | bg |
| `--surface` | `#1C1C1E` | `#FFFFFF` | card |
| `--surface-2` (fill) | `#2C2C2E` | `#E5E5EA` | fill |
| `--text` | `#F5F5F7` | `#1D1D1F` | text |
| `--muted` | `#A1A1A6` | `#5C5C61` | sub |
| `--line` | `#38383A` | `#D8D8DC` | line |
| `--accent` | `#4CD7A6` | `#00704E` | tint |
| `--on-accent` (new) | `#00261A` | `#FFFFFF` | on |
| `--tint` (soft) | `#12312A` | `#E0F2EB` | soft |
| `--warn` | `#FFB340` | `#8A5200` | warn |
| `--bad` | `#FF7A72` | `#B3261E` | bad |
| `--ok` | `#4CD7A6` | `#00704E` | (tint) |

Radii from the design go into `@theme`: card 16–20 px, ayah card 18 px, inner
panel 14 px, pill 22 px, segmented 11/9 px. Type: large title 34/700,
title 22/700, headline 17/600, body 15–16, footnote 13, caption 12/11.
`--font-sans` becomes `-apple-system, BlinkMacSystemFont, var(--font-inter),
system-ui, sans-serif`. Space Grotesk is dropped from headings, which saves a
font download.

### 2. Contrast (checked)

These are WCAG ratios for the design's pairs. All are at least 4.5:1:

| Pair | Dark | Light |
| --- | --- | --- |
| sub on card | 6.61 | 6.65 |
| sub on fill | 5.42 | 5.30 |
| tint on card or bg | 9.38 | 5.49 |
| tint on fill | — | 4.88 |
| on-tint text | 8.96 | 6.13 |
| warn | 11.77 | 6.39 |
| bad | 6.71 | 6.54 |

### 3. Shell and wide screens

The phone layout follows `Noor Apple-style UI redesign.html` (390 × 844).
Tablet and desktop follow `Noor Apple-style UI redesign (1).html`: 26 iPad
boards at 820 × 1180, plus the reader at 1180 × 820. Both files use the same
palette.

- **Phones (< 641 px):** the bottom `TabBar` is fixed and uses
  `safe-area-inset-bottom`. It is a server component with `LocaleLink`s, and
  only the active state is a tiny client part (`usePathname`). It is hidden
  inside the reader while a take is running, so the mic pill sits at the
  bottom.
- **Tablet and desktop (≥ 641 px), most screens:** a left **sidebar nav**,
  220 px wide. It shows "Noor" (24/700) and the same tab items as 48 px rows
  with radius 12. The current item is tint on soft. A border on the inline
  end separates it from the page. Content sits in a centred column of at
  most 720 px with 32/28 px padding. Large titles are 40 px. The surah list
  becomes a **2-column card grid** (cards: radius 18, at least 68 px tall).
- **Reader on tablet and desktop:** three columns:
  1. A **76 px icon rail** (the tab items as 60 × 60 tiles with an 11 px
     label, on the card background).
  2. A **surah aside**, 268 px in portrait and 300 px in landscape, holding:
     - a "Surahs" title and an "All 114" link;
     - a search field and the All/Meccan/Medinan filter;
     - 56 px rows, with the current surah in tint on soft.
     This replaces today's `SurahSidebar`.
  3. The **reading column**, centred, at most 720 px. It has the header
     (title 22 px, meta and Aa) and the segmented modes, then the ayat.
- **Session panel:** the iPad boards don't show it. On wide desktops
  (≥ 1280 px) it stays as a fourth column after the reading column. Below
  that width it sits above the mic pill at the end of the reading column.
  Nothing is removed (§5).
- The design's offline status line is **not** built (see proposal).
- The desktop footer stays, under the content column, for SEO links.
- Tabs are links, not client routing state, so every tab is a real URL and
  can be cached. New routes: `/saved`, `/practice` and `/settings`. Saved is
  client-rendered from `localStorage`. Practice and Settings are static.

### 4. Bookmarks and continue reading

| | `localStorage` (**chosen**) | Supabase table |
| --- | --- | --- |
| Works signed out and offline | Yes | No |
| Cost at 1M users | 0 | Rows, writes and RLS policies |
| Privacy | Stays on the device; nothing new to declare | New personal data, so a policy change |
| Cross-device | No | Yes (later, opt-in, can sync from local) |

- `src/lib/reader/bookmarks.ts`: a pure store with versioned JSON
  (`{ v: 1, items: { key: "2:255", savedAt } [] }`), at most 500 items. Bad
  JSON resets to empty. It has unit tests.
- `src/lib/reader/last-read.ts`: `{ surah, slug, ayah, at }`. It is written
  by an `IntersectionObserver` on ayah cards, debounced to 1 s.
- The home "Continue reading" card is a client island. It shows nothing on
  the server, which keeps the HTML static (INVARIANT 6), and shows Al-Fatihah
  when there is no history. Nothing new is sent to a server, so the privacy
  policy only gains one sentence about on-device storage.

### 5. Feature checklist (nothing is removed)

Each item below must still work after the change, at its new place:

| Feature today | Where it lives after the redesign |
| --- | --- |
| Language switcher (56 UI languages) | Home "EN" button, Settings › Language list |
| Theme toggle | Settings › Appearance |
| Install app popover | Settings › More › Install app |
| Login / account / Google sign-in | Settings › Account row; top bar on desktop |
| Support / donation | Settings › More › Support Noor |
| Feedback (open button, popup) | Settings › More › Send feedback; popup unchanged |
| FAQ, Privacy, blog/about/contact/terms links | Settings › More; desktop footer |
| Juz browsing | All surahs screen: segmented Surah / Juz |
| Surah search (hero search) | Home search field |
| Meccan/Medinan filter, show more | Home segmented control, list "Show more" |
| Reader modes: Read / Read with AI / Memorize | Segmented control in the reader header |
| List / Flow view | Aa sheet (Reading section) |
| Surah sidebar, prev/next surah, search in surah | Wide screens: sidebar; phones: header menu |
| Hide session panel / surah list | Aa sheet toggles |
| Reader settings (font, sizes, hide translation/Arabic, translation choice) | Aa sheet |
| Ayah audio ▶ + word-sync highlight | Play pill on each ayah card |
| Tafseer (sheet, other languages, full page) | Inline panel + "Read full tafsir ›" page |
| Ayah actions: copy, share targets, email, report | ⋯ ayah options sheet |
| Mic dock: start/stop/retry/start over, peek/hide all, setup progress, errors, mic permission panel | "Practise by recitation" pill + expanded state |
| Session report: score, tiles, words to practise, voice replay (full + per ayah) | Session report card / screen |
| Profile details prompt, last-seen tracker, service worker | Unchanged (no UI or re-skinned only) |
| Admin dashboard | New tokens only |

### 6. RTL and i18n

- Only logical classes (`ps-`, `me-`, `start-`). Chevrons use
  `rtl:-scale-x-100`. The tab order follows the document direction.
- New strings (`tabs.*`, `home.continueReading`, `saved.*`, `practice.*`,
  `settings.*`, `ayahMenu.bookmark|repeat|memorize`) go into `en.json`
  first. Other languages fall back to English, then go through the
  `add-ui-language` flow.

## Risks

- **The redesign is wide.** It is split into ~12 tasks, each shippable with
  `make check` green. Visual regressions are caught with a screenshot pass
  on 390 px and 1280 px after each screen.
- **Tab bar against the mic pill on phones:** both live at the bottom. The
  tab bar hides while a take is running and comes back on finish.
- **System fonts look different** between Apple and other platforms.
  Accepted: the design asks for the system stack, and Inter stays as the
  fallback.
