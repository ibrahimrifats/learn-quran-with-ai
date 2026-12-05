## 1. Fonts and preloads

- [ ] 1.1 Amiri Quran `display: "optional"`; don't preload it on home; preload Inter latin only
- [ ] 1.2 Stop preloading the navbar logo

## 2. Home hero

- [ ] 2.1 640w posters (light and dark); `preload()` with `imageSrcSet`/`imageSizes`
- [ ] 2.2 Start the hero video after `load` or idle

## 3. Reader

- [ ] 3.1 Check the Quran Lab SDK version (AGENTS.md); warm the model only on AI intent
- [ ] 3.2 Prerender juz 30; re-align the `#ayah-N` anchor after `document.fonts.ready`

## 4. Offline pack

- [ ] 4.1 Remove `BUILD_ID` from the pack key (test)
- [ ] 4.2 Second-language prompt: non-modal, no blur, at idle

## 5. Settings

- [ ] 5.1 Same-height skeleton for the offline group
- [ ] 5.2 Count storage at idle, not on every download state change

## 6. Verify

- [ ] 6.1 `make check`; `pnpm build` keeps surah routes `○`/`◐`
- [ ] 6.2 Count the preloads in the built home and surah HTML
- [ ] 6.3 Lighthouse mobile before and after (the maintainer runs it); add the results to `docs/performance/`
