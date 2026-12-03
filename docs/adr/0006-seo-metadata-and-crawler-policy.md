# 0006: SEO metadata from one helper; index only pages with real content; allow AI crawlers

- Status: accepted
- Date: 2026-12-02

## Context
Noor serves the same surah in 56 languages. Without hreflang, search
engines can't tell these versions apart. About 350,000 ayah URLs
(6,236 × 56) were crawlable, but most have no tafseer in their language:
each one is a single line of its surah page. AI answer engines (ChatGPT
search, Claude, Perplexity, Google AI Overviews) read the same
server-rendered pages as classic search. Their crawlers are controlled
separately from the crawlers that collect AI training data. Research:
`docs/seo/`. Change: `openspec/changes/add-seo-geo-foundation`.

## Decision
- **One helper.** Every public page builds its metadata with
  `buildPageMetadata` (`src/lib/seo/metadata.ts`): an absolute
  self-canonical, hreflang for every locale plus x-default, Open Graph and
  Twitter tags. Structured data comes from `src/lib/seo/json-ld.ts`.
- **Hreflang in each page's `<head>`, not the sitemap.** It adds about
  440 B gzipped per page. In the sitemap it would add roughly 38 MB.
- **Ayah pages are indexed only when they have tafseer.** The page must
  have its own language's tafseer, not the English fallback. Every other
  ayah page is `noindex, follow`.
- **Sitemaps.** `/sitemap.xml` holds the core pages × locales. Each
  tafseer language gets its own `/tafseer/sitemap/{lang}.xml`.
- **Crawlers.** `robots.txt` names the search and AI-search crawlers and
  always allows them. Training crawlers follow one switch,
  `ALLOW_AI_TRAINING_CRAWLERS`. It is set to allowed: the site is free and
  educational, and its text is already public with attribution.

## Consequences
- **New pages:** a page calls `buildPageMetadata`, and gets listed in
  `corePaths` (`src/lib/seo/sitemap-entries.ts`) if it should be indexed.
- **Tafseer imports:** when tafseer is imported for a new language, its
  ayah pages become indexable and get a sitemap automatically.
- **Production:** builds default to `https://learnquranwithai.org`
  (`src/config/site-url.ts`). `NEXT_PUBLIC_SITE_URL` overrides it, for
  example on a preview host.
- **AI training:** to opt out, flip `ALLOW_AI_TRAINING_CRAWLERS` to
  `false`. Search visibility is unaffected.
- **Not access control:** `robots.txt` is a request, not access control.
  Private data stays protected by auth and Row Level Security.

## Alternatives considered
- **`next-seo` package:** duplicates the built-in Metadata API and adds a
  dependency.
- **Edge proxy adding `Link` / `X-Robots-Tag` headers:** logic lives
  outside the cached page, with two sources of truth.
- **Indexing every ayah page:** lots of thin, near-duplicate URLs can lower
  how search engines rate the whole site.
- **Blocking training crawlers:** both research packages show this doesn't
  help search visibility. It's kept as a one-line switch for the future.
