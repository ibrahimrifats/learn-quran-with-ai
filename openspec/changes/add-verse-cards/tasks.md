## 1. Foundation
- [ ] 1.1 Card assets to `public/cards/` (WebP), fonts: Crimson Text, Hind Siliguri, Noto Serif Bengali (OFL, self-hosted)
- [ ] 1.2 `lib/verse-cards/fit.ts` (spec §3) + tests; card props type
- [ ] 1.3 Card frame: 1080 × {1080,1350,1920}, CSS-scaled preview

## 2. Templates
- [ ] 2.1 Port VerseCard01–20 from the design canvas, one component each, exact values
- [ ] 2.2 Visual reference test per template (4:5) against the design export

## 3. Page and picker
- [ ] 3.1 `/[locale]/verse-cards`, static; `?ref=` read on the client
- [ ] 3.2 Verse picker reusing the surah search; ayah list
- [ ] 3.3 Gallery of all cards; editor panel (mobile / tablet / desktop as designed)

## 4. Export
- [ ] 4.1 html-to-image export after fonts are ready; 1× and 2×; file name `noor-<surah>-<ayah>-<template>.png`
- [ ] 4.2 Web Share with file, fallback download; alt text

## 5. Entry point
- [ ] 5.1 "Share as image" in the ayah ⋮ menu (accent colour)

## 6. Review
- [ ] 6.1 Bundle and static checks (goals 3–4); ADR for client-side image export
