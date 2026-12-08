## Why

Readers want to share an ayah as a beautiful image. The maintainer supplied
the designs: 20 Noor verse cards and a card editor (design canvas, unpacked
from `apps/web/public/temp-quran/`), the build spec
(`temp-quran/verse-cards-spec.md`) and 50 more "AyahCanvas" templates
(`public/quran_verse_card_templates_50_designs.html`).

GitHub issue: _to be created on approval_.

**Goals (measurable):**

1. **What you see is what downloads.** The preview *is* the card, the same
   DOM at its 1080 px design size scaled down with CSS. The exported PNG
   matches the preview pixel for pixel (checked by a test that compares a
   render to a stored reference for each template at 4:5).
2. **Exact Quran text.** Arabic comes from `public/quran/arabic/*.json`;
   it is never typed or edited (INVARIANT 1). The translation comes from the
   reader's chosen translation with its credit.
3. **No cost to readers who don't use it.** Surah first-load JS grows by
   ≤ 1 KB (one menu item). The editor, templates, fonts and images load only
   on `/[locale]/verse-cards`. The surah route stays `○`/`◐`.
4. **Export ≤ 1.5 s** for a 2160 × 2700 PNG on a mid-range phone, after
   fonts are ready. Everything runs on the device: no server, no upload.
5. **Accessible and RTL**: picker, tabs and controls keyboard-usable; all
   UI text in `en.json`; alt text for the shared image as in the spec §7.

## What changes

| Area | Change |
| --- | --- |
| Route | `/[locale]/verse-cards` (static shell). `?ref=94:5` preselects a verse, read in the browser |
| Verse picker | The existing surah search (same component as Home/the surah list), then an ayah list with search; ayah ranges later |
| Ayah ⋮ menu | New item **Share as image**, in the accent colour, opening the editor with that ayah |
| Templates | The 20 Noor cards as React components, one file each, sharing `fit()` from the spec §3 and per-template `T` numbers |
| Gallery | "See all cards": every template rendered with the chosen verse, tap to edit |
| Editor | Text mode (Arabic / + translation), ratio (1:1, 4:5, 9:16), show surah, show ayah marker, standard / high quality; remembered on the device |
| Export | `html-to-image` → PNG, after `document.fonts.ready` and an explicit Amiri Quran check; Download, and Web Share with the file where supported |
| Assets | Paper, night, grain textures (WebP, ~150 KB each, from the design files) and the logo, in `public/cards/` |

**Out of scope (v1):** animated posts / MP4 (spec §9), the 50 AyahCanvas
templates (see decision below), translation fonts beyond Latin and Bangla
(other scripts use the system font in v1), iOS/Android apps.

## Options for rendering the PNG

| | A. `html-to-image` in the browser (recommended) | B. Server render (`next/og` / Satori) | C. Headless Chrome on a server |
| --- | --- | --- | --- |
| Matches preview | Same DOM, same fonts: yes | No: Satori supports a CSS subset (no blend modes, limited SVG/text shaping for Arabic) | Yes |
| Privacy / cost | On device, free | Server CPU per image | Heavy server, cost grows with users |
| Offline | Yes | No | No |
| Known gaps | `backdrop-filter` not captured (cards 5, 7, 8: replaced by the pre-blurred look the spec allows); `background-clip:text` (card 20) to verify | Arabic shaping risk | — |

## Risks

- Arabic shaping must match: same font files on screen and in export
  (embedded as data URLs by html-to-image). A visual test per template guards it.
- Very long ayat: past ~220 letters the editor suggests 9:16 (spec §3).
