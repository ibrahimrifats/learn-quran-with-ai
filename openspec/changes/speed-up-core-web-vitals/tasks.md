## 1. Fonts and preloads

- [x] 1.1 Amiri Quran `display: "optional"`, still preloaded everywhere: `next/font` in the root layout can't preload per route, and `optional` needs the preload. Preload Inter latin only
- [x] 1.2 Stop preloading the navbar logo (`fetchPriority="low"`, which skips React's automatic image preload)

## 2. Home hero

- [x] 2.1 640w posters (light and dark); `preload()` with `imageSrcSet`/`imageSizes`
- [x] 2.2 Start the hero video after `load` or idle

## 3. Reader

- [x] 3.1 Check the Quran Lab SDK version (AGENTS.md); warm the model only on AI intent
- [x] 3.2 Prerender juz 30 (English). The anchor re-align is not needed: with `optional` the font never swaps in late

## 4. Offline pack

- [x] 4.1 ~~Remove `BUILD_ID` from the pack key~~. Kept: each deploy clears the page cache (INVARIANT 8)
- [x] 4.2 Second-language prompt opens at idle; no backdrop blur. Making it non-modal moves to change 2

## 5. Settings

- [x] 5.1 Same-height skeleton for the offline group
- [x] 5.2 Count storage at idle, not on every download state change

## 6. Verify

- [x] 6.1 `make check`; `pnpm build` keeps surah routes `○`/`◐`
- [x] 6.2 Count the preloads in the built home and surah HTML
- [ ] 6.3 Lighthouse mobile before and after (the maintainer runs it); add the results to `docs/performance/`
