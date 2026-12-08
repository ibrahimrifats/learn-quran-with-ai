# Noor verse cards: build spec

Source of truth: the design canvas, pages **Verse cards** (`VerseCard01`–`VerseCard20`) and **Card editor** (`EditorMobile`, `EditorTablet`, `EditorDesktop`). Every card file is a component with props, so the CSS values in it are the exact values to build.

## 1. Canvas sizes

| Ratio | Use | Design size (px) | Export, standard | Export, high quality |
| --- | --- | --- | --- | --- |
| 1:1 | Post | 1080 × 1080 | 1080 × 1080 | 2160 × 2160 |
| 4:5 | Feed (default) | 1080 × 1350 | 1080 × 1350 | 2160 × 2700 |
| 9:16 | Story / Status | 1080 × 1920 | 1080 × 1920 | 2160 × 3840 |

The width is always 1080. Only the height changes. Every layout is a vertical flex column (header, flexible middle, footer), and backgrounds are `cover`. That means one template works at all 3 heights without extra layouts.

## 2. Card props (the same for all 20 templates)

| Prop | Type | Notes |
| --- | --- | --- |
| `arabic` | string | Exact Quran text from the app's data. Never retyped, never edited. |
| `translation` | string | From the selected translation. Empty means no translation block. |
| `surahEn`, `surahAr` | string | e.g. `Ash-Sharh`, `سُورَةُ الشَّرْح` |
| `refText` | string | `94:5`, or a range `2:255–257` |
| `ayahNo` | int | The last ayah number, shown in Arabic-Indic digits in the marker |
| `showTranslation` | bool | Arabic only, or Arabic + translation |
| `trLang` | `en` / `bn` | Picks the translation font and line height |
| `ratio` | `1:1` / `4:5` / `9:16` | |
| `showSurah` | bool | Header (surah band, label or pill) |
| `showMarker` | bool | Ayah-end medallion. **Only true when the selection ends at the end of an ayah.** Set it to false for part of an ayah. |

## 3. Text fitting (identical on every platform)

```js
const letters = arabic.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ\s]/g, '').length; // letters only, no harakat
const room = clamp(height / 1350, 0.82, 1.12);
const fit = (len, max, min, ref) => Math.round(clamp(max * Math.sqrt(ref / Math.max(len, 1)), min, max));
arSize = fit(letters, T.arMax * (showTranslation ? T.arTrK : 1) * room, T.arMin, T.arRef);
trSize = fit(translation.length, T.trMax * room, T.trMin, T.trRef) * (trLang === 'bn' ? 0.94 : 1);
marker size = arSize × 0.9, marker digits = arSize × 0.37
```

`T` holds the numbers for each template (they're at the top of each card's script). Line height: Arabic 1.75–1.9 (per template), English 1.38, Bangla 1.6.

The last Arabic word and the marker sit in one `white-space: nowrap` span, so the marker never starts a line by itself.

**Long selections:** above about 220 letters, the Arabic hits `arMin`. Then the editor should suggest "Use 9:16" or "Split into 2 cards" rather than shrink the text further.

## 4. Fonts (all free under the OFL; bundle them in the apps)

| Role | Font |
| --- | --- |
| Quran text | Amiri Quran |
| Surah names, marker digits | Amiri (400/700) |
| UI, sans translations, labels | Inter (400–900) |
| Serif English translations | Crimson Text (400, 400 italic, 600) |
| Bangla, sans | Hind Siliguri |
| Bangla, serif | Noto Serif Bengali |

**Wait for the fonts before exporting** (`await document.fonts.ready`, plus a check that `Amiri Quran` is loaded). If you export before the font arrives, the Arabic renders in the wrong font.

## 5. Shared images

| Asset | Size | Use |
| --- | --- | --- |
| `paper-cream.jpg`, `paper-cool.jpg`, `paper-navy.jpg` | 1440 × 2560 | Mushaf templates 1–4 |
| `night-portrait.jpg` | 1440 × 2560 | Noor Night (5) |
| `grain.png` | 256 × 256, tiled | Film grain on every card (`mix-blend-mode: overlay`, 0.18–0.55) |
| `noor-logo-color.png`, `noor-logo-white.png` | 200 px tall | Logo next to learnquranwithai.org |

Every ornament (surah band, medallion, zellige pattern, corners, arch, ticket) is vector SVG drawn inside the card, so it stays sharp at 2×.

## 6. The 20 templates

| # | Name | Look | Sample |
| --- | --- | --- | --- |
| 01 | Mushaf · Gold | Cream paper, gold surah band | 94:5 + English |
| 02 | Mushaf · Lapis | Cool paper, blue band | 13:28 Arabic only (long text) |
| 03 | Mushaf · Rose | Cream paper, terracotta band | 39:53 + Bangla |
| 04 | Mushaf · Midnight | Navy paper, gold band | 2:286 + English |
| 05 | Noor Night | Painted night sky | 2:186 + English |
| 06 | Crescent | Dark, amber crescent | 65:3 Arabic only |
| 07 | Mint Mesh | Pastel mesh, glass panel | 94:6 + Bangla |
| 08 | Dawn Glass | Peach to lilac, glass panel | 20:114 + English |
| 09 | Ticket | Red grain, perforated ticket with rays | 14:7 + English |
| 10 | Bubbles | Sky blue, glossy bubbles, boxed text | 2:153 + Bangla |
| 11 | Sunburst | Rays, oval title sticker | 112:1 + English |
| 12 | Ink | Black, large white Arabic | 1:1 Arabic only |
| 13 | Swiss | Off-white, big reference number, rules | 96:1 + English |
| 14 | Noor Teal | Logo gradient | 55:13 Arabic only |
| 15 | Zellige | Emerald star pattern, cream panel | 3:173 + Bangla |
| 16 | Mihrab | Sand, pointed arch window | 9:40 + English |
| 17 | Gold Frame | Deep green, double gold frame | 2:201 + English (long) |
| 18 | Notebook | Ruled paper, margin line | 50:16 + English |
| 19 | Split | Amber block with big reference | 2:152 + Bangla |
| 20 | Aurora | Plum gradient, gradient Arabic | 3:139 Arabic only |

Every card shows **learnquranwithai.org** with the Noor logo.

## 7. How to export the same image on web, Android and iOS

Use **one renderer**: the card as HTML/CSS (as on the canvas), rendered at its design size and captured.

- **Web:** mount the card off-screen at 1080 px wide, wait for the fonts, then capture it with `html-to-image` (`toPng`, `pixelRatio: 1` or `2`).
- **iOS and Android:** load the same HTML in an off-screen WebView at 1080 px and snapshot it (`WKWebView.takeSnapshot` on iOS, `WebView` drawn to a `Bitmap` on Android).

This gives one set of templates for all 3 platforms, and the same pixels everywhere. Don't rebuild the 20 templates in SwiftUI and Compose: they would drift apart. Two limits of `html-to-image`: it doesn't capture `backdrop-filter`, so the glass panels lose their blur (they still look right, because their backgrounds are soft gradients); and test `clip-path: path()` on the Ticket template.

**Download:** the PNG, named `noor-<surah>-<ayah>-<template>.png`.
**Share:** the Web Share API with a file where supported, and the native share sheet on iOS and Android. Fall back to download.
**Alt text** for the shared image: `<arabic> — <translation> (<surahEn> <refText>), learnquranwithai.org`.

## 8. Editor behaviour

- It opens from any ayah or selection ("Share as image"), with that verse already filled in. There's no typing of Quran text.
- The previews and thumbnails are the real templates with the same props, so what you see is what downloads.
- Text: a segmented control, Arabic / Arabic + translation. The language chips dim when Arabic only is selected.
- Size: 1:1, 4:5, 9:16. The preview resizes, and the export size is shown (e.g. "PNG · 2160 × 2700").
- Show: Surah name, and Ayah number (the marker toggle is off and disabled when the selection ends mid-ayah).
- Remember the last template, text mode, language and size on this device.
- **Mobile:** preview, verse, then a segmented control, tabs (Templates / Text / Size) and a fixed Download bar. **Tablet:** preview plus a 400 px panel. **Desktop:** template gallery, preview and panel.

## 9. Animated posts (several ayat)

- **Sequence:** the user selects a range (e.g. 94:5–8). Each ayah is one scene. Progress segments at the top show where you are in the sequence.
- **Looks:** Night, Paper, Ink and Mint (more can be added). Each is a background, text colours and an accent.
- **Motion:** `word` (words appear one by one, right to left), `fade`, `rise`, `ink` (blur to sharp). Arabic appears first, then the translation. Each scene fades out over its last 450 ms.
- **Smart timing:** `duration = clamp((1400 + arabicLetters × 120 + translationWords × 170) × pace, 2600, 9000)` ms, rounded to 0.1 s. Pace multipliers from Slow to Fast: 1.35, 1.15, 1, 0.88, 0.76. When "Follow recitation" is on and recitation audio is selected, use the audio's ayah timestamps instead.
- **Timeline:** one chip per ayah with its length. Tapping a chip jumps to it and pauses. "+" adds the next ayah.
- **Export:** MP4 (H.264, 30 fps, 1080 × 1920 by default; 1:1 and 4:5 also available), with optional recitation audio. Render frames from the same HTML (headless capture on web/server, WebView capture in the apps), then encode.
- **Smart (✦ centre button):** Still mode picks a template that suits the verse length and language. Animated mode switches on Smart timing with Word reveal.
