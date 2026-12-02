## Context

- Public URLs: English has no prefix (`/surah/x`), every other locale is
  `/{code}/surah/x` (`withLocale` in `src/lib/locale-path.ts`). There are 56
  locale codes in `src/config/languages.ts`.
- `SITE_URL` (`src/config/site-url.ts`) comes from `NEXT_PUBLIC_SITE_URL`.
- Pages set `generateMetadata` ad hoc. Only the ayah page has a canonical.
- Surah pages must stay static (INVARIANT 6, ADR 0002).
- Tafseer exists only for some languages, today only `bn`
  (`services.tafseer.availableLanguages()`).
- Both research packages stress three things: server-rendered text, correct
  canonical/`hreflang`, and honest structured data. There is no proven
  GEO-only markup, and `llms.txt` has near-zero observed crawler use.

## Goals / Non-Goals

**Goals:** one place that builds SEO metadata. Correct international
signals. A thin-page index policy. A deliberate crawler policy. Zero client
JS.

**Non-Goals:** writing educational/religious content, new content routes,
analytics, keyword research, PWA install UX (see the proposal's out of
scope).

## Options considered

| | A. Metadata API + `lib/seo` helpers | B. `next-seo` package | C. Edge proxy injects `Link`/`X-Robots-Tag` headers |
| --- | --- | --- | --- |
| Latency | none (static metadata in cached HTML) | none | one extra edge hop per request |
| Client bundle | 0 KB | ~0 (App Router mode) but adds a dependency | 0 KB |
| Cacheability | unchanged, pages stay `○`/`◐` | unchanged | risky, logic outside the cached page |
| i18n / RTL | uses existing UI text and `withLocale` | same, plus an extra abstraction layer | needs locale logic duplicated at the edge |
| Maintenance | small pure functions, unit-testable | outdated for App Router, mostly duplicates the built-in API | two sources of truth |
| Privacy / cost | no change | no change | more edge compute |

**Recommendation: A.** Next 16's Metadata API already supports
`metadataBase`, `alternates.canonical`, `alternates.languages`,
`openGraph`, `twitter` and `robots`. Pure helpers keep each page's
`generateMetadata` to a few lines and make the rules testable.

## Decisions

1. **`hreflang` goes in the HTML `<head>`, not the sitemap.**
   - In the sitemap it would cost about 6,700 URLs × 57 `xhtml:link` entries
     × ~100 B, roughly 38 MB. That's close to the 50 MB limit and slow to
     generate.
   - In the head it's ~57 tags (~4.5 KB raw, under 1 KB gzipped) inside HTML
     that's already cached.
   - Google accepts either method; using one avoids conflicts.
2. **Module layout in `src/lib/seo/`** (the existing empty files):
   - `site-config.ts`: brand name, `SITE_URL` re-export, the crawler-policy
     constants and the training-bot decision.
   - `metadata.ts`: `buildPageMetadata({ locale, path, title, description,
     locales?, index? })`. It returns a Next `Metadata` with an absolute
     canonical, a `languages` map (plus `x-default`), `openGraph`, `twitter`
     and `robots`. The pure function `alternatesFor(path, locales)` is
     exported for tests.
   - `json-ld.ts`: `organization()`, `website(locales)`,
     `webApplication()`, `breadcrumbs(items)`, `toJsonLdScript(value)` (the
     `<`-escaping currently inline in the FAQ page moves here),
     `learningResource()` / `article()` for future content pages.
   - A server component `src/components/seo/json-ld.tsx` renders the
     `<script>`.
3. **`og:locale`** is mapped from the locale code. Codes without a region
   use the bare language code, which Facebook accepts.
4. **Ayah index rule.** `index = tafseer !== null`. The ayah page already
   loads tafseer, so this adds no data fetch. With no tafseer, the
   `alternates.languages` list is limited to locales that have tafseer for
   that ayah.
5. **Sitemaps.** `generateSitemaps()` returns `core` plus `tafseer-{code}`
   for each tafseer language. A `tafseer-{code}` sitemap holds at most
   6,236 URLs. `robots.ts` builds the same id list.
   - The tafseer sitemap needs to know which ayahs have tafseer. If the
     tafseer port can't list covered ayahs cheaply, add
     `TafseerReader.coveredAyahs(lang)` (port → adapter → `services.ts`,
     ADR 0001) and test it.
6. **Crawler policy.** One `rules` entry per agent group. Training bots are
   controlled by `ALLOW_AI_TRAINING_CRAWLERS` in `site-config.ts` (the
   default is the maintainer's choice). Private data is protected by auth,
   not by `robots.txt`.
7. **Surah description** comes from a new `en.json` key, for example
   `seo.surahDescription`: "Read Surah {name} ({meaning}), {count} ayahs,
   in Arabic with {translation} translation. Free, with recitation practice
   and tafseer where available." It's formatted through `build-ui-text.ts`
   like `tafseer.pageTitle`. "Where available" keeps the text true for
   locales without tafseer.
8. **`llms.txt`** gets a short factual summary with links to the main
   sections, the FAQ and the privacy policy. It's treated as an experiment,
   not a ranking signal.
9. **Open Graph image.** The existing site-wide `opengraph-image.tsx` stays.
   Per-surah images are deferred because they would add build or runtime
   cost for little gain.

## Risks / Trade-offs

- **Untranslated locales show English descriptions under a foreign
  `hreflang`.** Mitigation: these pages still contain the locale's own Quran
  translation. Revisit with Search Console data.
- **Wrong `SITE_URL` in an environment breaks every canonical.**
  Mitigation: fail the build when `NODE_ENV=production` and
  `NEXT_PUBLIC_SITE_URL` is missing or `localhost`. This covers production
  builds only; preview deploys keep working.
- **`noindex` on ~340k ayah pages removes long-tail entry points.** This is
  intended: thin-content suppression hurts the whole domain. Pages
  automatically become indexable when tafseer is imported for a language.
- **CDN bot-blocking presets can still 403 AI search crawlers.** This is an
  ops check, noted in the tasks.

## Open Questions

- The training-crawler policy (proposal, "Decision needed").
- Whether `/blog`, `/about`, `/contact` and `/terms` (linked in the
  nav/footer) are planned. They aren't routes today, so they're excluded
  from the sitemap.
