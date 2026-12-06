## Why

Noor shows the Quran as a flowing list of ayat in one font (Amiri Quran).
Many readers learned on a printed mushaf and read by its pages. They know
where an ayah sits on a page, which line a ruku' starts on, and which page a
juz begins. Two printed mushafs cover most of our readers:

- **Madani 15-line (King Fahd Complex print):** the default in the Arab world
  and in most Quran apps.
- **IndoPak 15-line (Naskh):** the mushaf of Bangladesh, India and Pakistan.
  Our `bn`, `ur` and `hi` readers learned on it, and its letter shapes and
  marks differ from Madani. Uthmani text alone looks unfamiliar to them.

Readers have asked for this, and other Quran apps offer it as "Mushaf type"
(see the screenshots in the issue).

GitHub issue: _to be created_ (`gh` is not signed in on the dev machine;
link it here).

**Goals (measurable):**

- **Exactly like print:** each page shows the same words on the same 15 lines
  as the printed mushaf. Checked against the print on pages 1, 2, 50, 293,
  582 and 604 (Madani), and the matching IndoPak pages.
- **Fast on a mid-range phone on 4G:**
  - a page that wasn't opened before renders in **< 1 s**;
  - flipping to the next page is **< 100 ms**, because the neighbours are
    preloaded.
- **Small:**
  - one Madani page costs **≤ 230 KB** on the wire (layout plus that page's
    font). Measured on the 604 QCF V2 fonts: min 39 KB, median 166 KB,
    max 221 KB; page JSON 3–5 KB. The first goal of 120 KB can't be met
    without subsetting the fonts, which would change the publisher's files.
    Neighbours are preloaded at idle, so a flip still feels instant;
  - one IndoPak page costs **≤ 15 KB** after the first, which loads the one
    IndoPak font once.
- **The surah reader doesn't get heavier:** its first-load JS grows by
  **0 KB**, because the mushaf code is a separate route.
- **Static and cacheable:** mushaf pages are the same HTML for every visitor
  (INVARIANT 6), cached like surah pages, and readable offline once
  downloaded.

## What Changes

- **New route:** `/[locale]/mushaf/[mushaf]/[page]`, where `mushaf` is
  `madani` or `indopak`. A static page per mushaf page:
  - prerendered for page 1;
  - built and cached on first visit (ISR) for all other pages.
- **New static data** in `public/quran/mushaf/{mushaf}/`, snapshotted once at
  build time by a new `pnpm data:mushaf` script, like the timings:
  - `pages/{n}.json`: the lines of page n, word by word;
  - `index.json`: page ↔ surah/ayah, juz and hizb starts;
  - `fonts/`: the page fonts for Madani, and the one IndoPak font.
- **New port** `MushafReader` with a static-file adapter, wired by one line
  in `services.ts` and `client-services.ts` (ADR 0001).
- **Reader and settings:**
  - Settings › Reading gets "Mushaf type" (Madani / IndoPak) with a preview,
    like the screenshots.
  - The choice is kept on the device and only decides which mushaf URL Noor
    opens. Page HTML never depends on it.
  - The surah reader gets "Open in mushaf" on each ayah's menu and in the
    top bar. It opens the page that holds that ayah.
- **Offline:** Settings › Offline gets "Download mushaf". It reuses
  `runPack` and the service worker's data cache.
- **UI text:** new keys in `en.json` first. The mushaf page itself is
  always right to left, in every interface language.

## Options compared

| | **A. Per-page glyph fonts + layout JSON** | **B. One script font + line layout JSON** | **C. Scanned page images** |
| --- | --- | --- | --- |
| How it looks | Exactly the print: each word is a glyph drawn for that page | Same words per line as print. Letter shapes come from one font, close to print | Exactly the print |
| Size per page | ~5 KB layout + ~40–100 KB font *(measure in 1.2)* | ~5 KB layout; one font (~100–300 KB) loaded once | ~100–250 KB image |
| Sharp on any screen | Yes (vector) | Yes | No (blurs when zoomed) |
| Word-level features (highlight while audio plays, tap a word) | Yes, each word is an element | Yes | No |
| Screen readers and copy | Glyphs are private-use codes, so we add Unicode text (see design) | Real Unicode text | Needs alt text per page |
| Cacheability and offline | Static files, immutable | Static files, immutable | Static files, heavy offline (~100 MB) |
| RTL / i18n | RTL by construction | RTL by construction | n/a |
| Privacy and running cost | No third party at runtime, no server work | Same | Same |
| Data available for | Madani (King Fahd glyph fonts) | IndoPak (IndoPak text + IndoPak font + 15-line layout) *(confirm in 1.1)* | Both, but rights are often unclear |

**Recommendation:**

- **Madani: option A.** It's the only way to match the print exactly while
  staying sharp, light and word-addressable.
- **IndoPak: option B.** As far as we know, no per-page glyph font is
  published for the IndoPak 15-line print, and IndoPak readers mainly need
  their script and line breaks, which B gives with a single font.

Both mushafs share one port, one page component and one data script. Only
how a word is drawn differs: a glyph code for Madani, Unicode text for
IndoPak. C is rejected: it's heavy, blurry, has no word features and
unclear rights.

### Decisions (taken 2026-12-06)

1. **Licence (INVARIANT 2): approved by the maintainer.**
   - Madani: QCF V2 page fonts and the 1421 line layout of the King Fahd
     Glorious Qur'an Printing Complex, served by quran.com
     (`static.qurancdn.com`, `api.qurancdn.com`, mushaf 1).
   - IndoPak: the 15-line Qudratullah layout (quran.com mushaf 6, 610
     pages) with the IndoPak Nastaleeq font from quran.com.
   - What we found: the Quranic Universal Library FAQ says its resources are
     free for anyone building for the Quran, commercial use included; the
     individual QUL resource pages still say "Licence: Not yet confirmed".
     The King Fahd Complex's stated policy, quoted by others, is free
     copying and distribution; its own page for it returns 404. The
     maintainer accepted this. The source and font source are shown under
     every page and stored in each `index.json`.
   - The files are copied into `public/`, never loaded from a third party
     at runtime.
2. **IndoPak edition:** Qudratullah 15-line (mushaf 6), the one quran.com
   offers with full line data.
3. **Madani edition:** the 1421 print (QCF V2). The 1405 print (QCF V1) can
   come later on the same code.

## Out of scope

- Recitation practice (Read with AI, Memorize) on the mushaf page. It stays
  in the surah reader. The mushaf page links back to it.
- Tajweed colours, the 1405 print, IndoPak 13/16-line and Warsh.
  - The first three can follow on the same port.
  - Warsh is a different riwaya, while our audio, timings and AI checking
    are all Hafs.
- Changing the reader's Arabic font (KFGQPC Hafs, Me-Quran). That's a
  separate, code-only change.
- Translations on the mushaf page. It shows Arabic only, like print, and
  links to the reader for meaning.
