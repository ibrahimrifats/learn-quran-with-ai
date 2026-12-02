## ADDED Requirements

### Requirement: Absolute self-canonical on every indexable page
Every indexable public page SHALL declare one absolute
`<link rel="canonical">` built from `NEXT_PUBLIC_SITE_URL` and the page's
own locale path. Tracking or reader-UI query parameters (`?mode=`, `utm_*`)
SHALL NOT appear in the canonical.

#### Scenario: Bengali surah page
- **WHEN** a crawler fetches `/bn/surah/al-mulk?mode=ai`
- **THEN** the HTML contains `<link rel="canonical" href="{SITE_URL}/bn/surah/al-mulk">`

#### Scenario: English uses the unprefixed URL
- **WHEN** a crawler fetches `/surah/al-mulk`
- **THEN** the canonical is `{SITE_URL}/surah/al-mulk`, not `/en/surah/al-mulk`

### Requirement: Reciprocal hreflang alternates
Every indexable page that exists in all supported locales SHALL list one
`<link rel="alternate" hreflang>` per supported locale, including itself,
plus `hreflang="x-default"` pointing to the English (unprefixed) URL. Every
page in a set SHALL list the same alternates.

#### Scenario: Surah alternates
- **WHEN** any locale version of `/surah/al-fatihah` is rendered
- **THEN** it lists 56 locale alternates plus `x-default`, and the list is identical across all 56 versions

#### Scenario: Ayah page with tafseer in one language only
- **WHEN** an ayah page is indexable only in `bn`
- **THEN** no `hreflang` points to the non-indexable locale versions

### Requirement: Localized titles, descriptions and social metadata
Every indexable page SHALL have:
- a localized `<title>` and a `<meta name="description">`
- `og:title`, `og:description`, `og:url` (equal to the canonical),
  `og:locale`, `og:site_name` and `og:image`
- `twitter:card=summary_large_image`

All text SHALL come from UI text (`en.json` first) or verified data, never
hard-coded strings.

#### Scenario: Surah page description
- **WHEN** `/id/surah/al-kahf` is rendered
- **THEN** the description names the surah, its ayah count and that it is shown with a translation, using the Indonesian UI text if translated and English otherwise

### Requirement: Thin pages are not indexed
Ayah pages SHALL be indexable only when the page's locale has tafseer for
that ayah. Every other ayah page SHALL render
`<meta name="robots" content="noindex, follow">`. The login page SHALL be
`noindex`.

#### Scenario: Ayah without tafseer
- **WHEN** `/fr/surah/al-baqarah/255` is rendered and French has no tafseer
- **THEN** the page has `noindex, follow` and is absent from every sitemap

#### Scenario: Ayah with tafseer
- **WHEN** `/bn/surah/al-baqarah/255` has Bangla tafseer
- **THEN** the page is indexable and listed in the Bangla tafseer sitemap

### Requirement: Segmented sitemaps listing only canonical URLs
The sitemaps SHALL list only canonical, indexable, 200-status URLs:
- one core sitemap: home, surah list, FAQ, privacy, 114 surahs and 30 juz,
  each in every locale
- one sitemap per tafseer language, holding only its indexable ayah pages

Each sitemap SHALL stay under 50,000 URLs. `robots.txt` SHALL list every
sitemap.

#### Scenario: robots lists all sitemaps
- **WHEN** `/robots.txt` is fetched and Bangla is the only tafseer language
- **THEN** it lists the core sitemap and the Bangla tafseer sitemap with absolute URLs

### Requirement: Explicit search and AI crawler policy
`robots.txt` SHALL:
- disallow `/api/` and `/monitoring` for every agent
- explicitly allow public pages for Googlebot, Bingbot, OAI-SearchBot,
  Claude-SearchBot, Claude-User and PerplexityBot
- set the policy for model-training crawlers (GPTBot, ClaudeBot,
  Google-Extended) from a single configuration constant

#### Scenario: Training opt-out does not hide search
- **WHEN** the training policy is set to disallow
- **THEN** GPTBot and ClaudeBot are disallowed, while OAI-SearchBot and Claude-SearchBot are still allowed

### Requirement: Structured data matches visible content
The home page SHALL emit one JSON-LD `@graph` with:
- `Organization`
- `WebSite` (with `inLanguage`)
- `WebApplication`: `applicationCategory: EducationalApplication`,
  `isAccessibleForFree: true`, offer `price: "0"`

Surah and ayah pages SHALL emit a `BreadcrumbList` that matches their visible
navigation. JSON-LD SHALL be escaped so its text can't close the `<script>`
tag. It SHALL NOT include ratings, reviews or any claim not visible on the
page.

#### Scenario: Script-safe output
- **WHEN** a surah name or description contains `</script>`
- **THEN** the serialized JSON-LD contains `</script>` and the page markup is unaffected

### Requirement: Metadata adds no client JavaScript and keeps pages static
All SEO metadata and JSON-LD SHALL be rendered on the server. The surah page
SHALL NOT read cookies, headers or search params to produce it, and
`pnpm build` SHALL still show the surah route as `○` or `◐`.

#### Scenario: Build output
- **WHEN** `pnpm build` runs after this change
- **THEN** `/[locale]/surah/[slug]` is not marked `ƒ` and the first-load JS of that route is unchanged
