## 1. SEO helpers (pure, tested)

- [x] 1.1 Fill `src/lib/seo/site-config.ts` with brand, `SITE_URL`, crawler agent lists and the `ALLOW_AI_TRAINING_CRAWLERS` decision. The production guard became documentation instead: `NEXT_PUBLIC_SITE_URL` is in `.env.example`, and ADR 0006 says it must be set. A hard build failure would break preview deploys. `make check` passes.
- [x] 1.2 Fill `src/lib/seo/metadata.ts`: `alternatesFor` and `buildPageMetadata` (absolute canonical, `hreflang` + `x-default`, Open Graph, Twitter, robots). Add `metadata.test.ts` covering English with no prefix, a prefixed locale, a restricted locale list, `noindex` and `og:url === canonical`. `make check` passes.
- [x] 1.3 Fill `src/lib/seo/json-ld.ts` (Organization, WebSite, WebApplication, BreadcrumbList, LearningResource/Article builders, `toJsonLdScript`). Add `src/components/seo/json-ld.tsx`. Write `json-ld.test.ts`, including the `</script>` escaping case. `make check` passes.

## 2. UI text

- [x] 2.1 Add the `seo.*` keys (surah description, surah list, juz, home descriptions) to `en.json` and the formatters to `build-ui-text.ts`. `messages.test.ts` passes. `make check` passes.

## 3. Pages

- [x] 3.1 `[locale]/layout.tsx`: `metadataBase`, default Open Graph/Twitter, `og:site_name`. `make check` passes.
- [x] 3.2 Home: `buildPageMetadata`, plus the Organization/WebSite/WebApplication JSON-LD graph. `make check` passes.
- [x] 3.3 Surah list, juz, FAQ (switch to the shared `toJsonLdScript`) and privacy: `buildPageMetadata`. Login: `noindex`. `make check` passes.
- [x] 3.4 Surah page: description, canonical, `hreflang`, BreadcrumbList. Confirm no cookie/header/searchParams reads. `make check` passes.
- [x] 3.5 Ayah page: `index` only when tafseer exists, alternates limited to tafseer locales, BreadcrumbList. `make check` passes.

## 4. Crawling

- [x] 4.1 `robots.ts`: per-agent rules from `site-config.ts` that list every sitemap id. Add a test for the policy builder covering the "training off, search on" case. `make check` passes.
- [x] 4.2 `sitemap.ts`: `generateSitemaps` (`core` + `tafseer-{code}`). Use the Next 16 async `id`. Juz pages are left out: the route is still a 404 placeholder. No new port was needed: `forSurah` is already cached. `make check` passes.
- [x] 4.3 Write `public/llms.txt` (short, factual, links only). `make check` passes.

## 5. Verify against the goal

- [x] 5.1 Run `make build`. The surah route is `○`/`◐`. No client module was added (all SEO code is server-only). The only client payload change: the three `seo.*` strings (~0.35 KB) travel inside the messages JSON.
- [x] 5.2 With JS disabled, `curl` the home page, `/bn/surah/al-mulk`, `/bn/surah/al-baqarah/255` and `/fr/surah/al-baqarah/255`. Check the canonical, `hreflang` count (57), robots meta, JSON-LD and gzipped head size increase (≤ 1 KB).
- [ ] 5.3 Validate the JSON-LD of each template in the Schema.org validator / Rich Results Test (manual, after deploy).
- [ ] 5.4 Ops note for the maintainer: submit the sitemaps to Search Console and Bing, and check that CDN bot rules don't block OAI-SearchBot, Claude-SearchBot or PerplexityBot.
- [x] 5.5 Add ADR `0006-seo-metadata-and-crawler-policy.md`.
- [ ] 5.6 Archive the change with `openspec-archive-change` (the OpenSpec CLI could not run in the agent session).
