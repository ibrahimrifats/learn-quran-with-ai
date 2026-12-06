## 1. Config and loader

- [x] 1.1 `GA_MEASUREMENT_ID = "G-NZ73908S9T"` and `isGaEnabled` (production only, id must match GA4 format `G-…`) in `src/config/analytics.ts`
- [x] 1.2 `src/components/analytics/google-analytics-script.tsx`: gtag.js plus inline `config` with `lazyOnload`; Google signals and ad personalization off; renders nothing when disabled
- [x] 1.3 Unit test (`src/lib/analytics/google-analytics.test.ts`, Node, no DOM): id validation rejects GTM/UA/injected values; `config` call carries the id and the two `false` flags
- [x] 1.4 Render it next to `<ClarityScript />` in `app/[locale]/layout.tsx`. `make check` passes

## 2. Privacy policy (INVARIANT 4)

- [x] 2.1 `en.json → privacy`: describe GA4 (pages visited, referrer, device, browser, approximate country; cookies; not for ads; how to block) in "How the site is used", and add Google Analytics to "Services we use"
- [x] 2.2 `PRIVACY_POLICY_UPDATED` is already 2026-12-06 (today), no bump needed. `make check` passes

## 3. Verify

- [x] 3.1 `make build`: surah route still `○`/`◐`; first-load JS unchanged
- [ ] 3.2 Production build locally (`pnpm start`): gtag.js loads at idle, `collect` requests succeed under COEP `credentialless`, no console errors; a home → surah navigation sends a second `page_view`
- [ ] 3.3 After deploy: visit appears in GA4 Realtime (maintainer); Lighthouse `/` and `/surah/abasa` within ±5% of baseline
