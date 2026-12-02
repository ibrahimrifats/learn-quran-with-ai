## Why

Two research packages (the Gemini SEO/GEO report and
`docs/learn-quran-with-ai-seo-research-package.zip`) agree on one thing:
before any keyword or content work pays off, the site needs a correct
technical foundation that Google, Bing and the AI search engines (ChatGPT
Search, Claude, Perplexity, Google AI Overviews) can read. Both say there is
no secret GEO markup. AI search uses the same indexable, server-rendered,
well-described pages as classic search.

Noor already has `robots.ts`, `sitemap.ts`, `manifest.ts`, an Open Graph
image and FAQ JSON-LD. What's missing:

- No `metadataBase`, so canonical and Open Graph URLs are not absolute.
- No `hreflang` anywhere. The same surah exists in 56 languages, and without
  it search engines can't tell them apart. They may pick the wrong one or
  treat them as duplicates.
- A canonical URL only on ayah pages.
- No localized `og:*` / `twitter:*` tags, and no `og:locale`.
- Surah pages have a title but no meta description.
- No site identity data (`Organization`, `WebSite`, `WebApplication`) and no
  `BreadcrumbList`.
- ~350,000 ayah URLs (6,236 × 56) are crawlable with no index policy. Most
  of them have no tafseer in that language and are thin pages.
- `robots.txt` has no explicit policy for AI crawlers.
- `src/lib/seo/*.ts` and `public/llms.txt` exist as empty files.

GitHub issue: _to be created on approval_ (link here).

**Goal (measurable):** every URL in the sitemap returns server-rendered
HTML with an absolute self-canonical, a reciprocal `hreflang` set (one entry
per locale plus `x-default`), localized title, description and Open Graph
tags, and valid JSON-LD. Unit tests check this for the URL builders and
sitemap. Constraints:

- adds **0 bytes of client JavaScript**
- the surah route stays `○`/`◐` in `pnpm build` (INVARIANT 6)
- surah page HTML grows by no more than 1 KB gzipped

## What Changes

- Fill `src/lib/seo/` with pure helpers for site config, per-page metadata
  (canonical, `hreflang`, Open Graph, Twitter) and JSON-LD builders.
- Set `metadataBase` and default Open Graph/Twitter metadata in the
  `[locale]` layout.
- Add canonical, `hreflang` and descriptions to the home, surah list, surah,
  ayah, juz, FAQ and privacy pages. Login gets `noindex`.
- Ayah pages are indexed only when that locale has tafseer for the ayah.
  Otherwise they get `noindex, follow`.
- Split the sitemap with `generateSitemaps`:
  - one core sitemap (pages × locales)
  - one sitemap per tafseer language, holding only its indexable ayah pages
- AI crawler policy in `robots.ts`:
  - allow search crawlers explicitly (OAI-SearchBot, Claude-SearchBot,
    Claude-User, PerplexityBot, Googlebot, Bingbot)
  - model-training crawlers per the decision below
- JSON-LD:
  - `Organization` + `WebSite` + `WebApplication` (free, `price: 0`) on the
    home page
  - `BreadcrumbList` on surah and ayah pages
- Write a short, factual `public/llms.txt`. It's marked as experimental in
  the design and promises nothing.
- New `en.json` keys for the surah meta description template. Other
  languages fall back to English (INVARIANT 10).

### Decision needed from the maintainer

**AI training crawlers (GPTBot, ClaudeBot, Google-Extended).** The two
research packages disagree. Gemini recommends allowing them for maximum
reach. The zip's template disallows them. Search visibility in ChatGPT,
Claude and Perplexity is controlled by the *search* bots either way.
Recommended: **allow**. The project is free and educational, and the Quran
text is already public. The policy is one constant, so it's easy to flip.

## Out of scope

These need a maintainer or scholar, or have no data yet:

- **Educational content pages** from the content roadmap: pillar guides,
  `/questions/*`, Quranic Arabic, tajweed, memorization guides. INVARIANT 2
  forbids AI-generated religious content. Each page needs a human author and
  a qualified reviewer. This change only provides the templates they'll use
  (Article/LearningResource JSON-LD helpers are designed but not used yet).
- Keyword volumes, competitor backlink audits, Search Console and GA4 setup.
  These need accounts the research could not access.
- A production domain choice. `NEXT_PUBLIC_SITE_URL` already drives it.
- New routes from the research URL map (`/quran-vocabulary`, `/quran-search`
  and others). These are separate features with their own data.
- Pruning which of the 56 UI locales are indexed. Every locale ships its own
  verified Quran translation, so each has real localized content. Revisit
  with Search Console data.
- PWA install prompts, analytics events, server-log bot monitoring.

## Capabilities

### New Capabilities
- `seo-discoverability`: how public pages describe themselves to search and
  AI engines. Covers canonical/`hreflang`, metadata, structured data,
  sitemaps, the crawler policy and indexing rules for thin pages.

### Modified Capabilities
_None_ (no existing specs in `openspec/specs/`).

## Impact

- **Code:** `src/lib/seo/*` (new content), `src/app/robots.ts`,
  `src/app/sitemap.ts`, `src/app/[locale]/layout.tsx`, the `generateMetadata`
  of 8 pages, `en.json`, `build-ui-text.ts`, `public/llms.txt`.
- **Runtime:** metadata only, rendered on the server. No client JS, no new
  dependencies, no cookie/header reads (static caching unchanged).
- **Ops:** after deploy, submit the sitemaps in Search Console and Bing
  Webmaster Tools. Check that no CDN "block AI bots" preset overrides
  `robots.txt`.
