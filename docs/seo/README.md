# SEO, GEO, AEO and ASO strategy

This folder is the durable plan for how people find **Noor** through classic
search (Google, Bing), AI answer engines (Google AI Overviews / AI Mode,
ChatGPT Search, Claude, Perplexity, Copilot), and app-style discovery (PWA
install, and app stores if a store build ever exists).

It distills two research reports written in December 2026 (one by Gemini, one
by ChatGPT as a CSV package). Both raw reports will be deleted. Anything
useful from them now lives here, rewritten and checked against this repo's
real routes and rules.

Read `INVARIANTS.md` first. Every idea here must respect it. Most
importantly:

- **Never generate religious content with AI** (INVARIANT 2). Every guide,
  FAQ answer or tafseer page needs a **human author and a qualified
  reviewer**.
- **Only verified, licensed sources** for Quran text, translation, tafseer
  and recitation (INVARIANTS 1 and 2).
- **Free for everyone, no ads, no paywall** (INVARIANT 3).
- **Privacy by default**: recitation audio stays on the device (INVARIANT 4).


## Goal

Turn Noor into the free, trusted, multilingual place where people **learn**
the Quran (read, understand, practise recitation, memorise), not only read
it. Growth should come from useful pages and tools first, page count last.

Growth loop we are aiming for:

1. A learner finds a useful page (search or AI answer).
2. They read, practise recitation or memorise in the app.
3. They install the PWA and come back.
4. Teachers, communities and trusted sites share and cite Noor.
5. Search engines and AI engines see those signals and show Noor more.


## Evidence boundary (read this before using any number)

Neither research report had access to Google Ads Keyword Planner, Search
Console, Ahrefs, Semrush or Moz. So:

| Data | Status | How to get the real thing |
| --- | --- | --- |
| Monthly search volume | **Not measured** | Keyword Planner / Google Ads API, per country and language |
| Keyword difficulty (KD) | **Not measured** | Ahrefs / Semrush / Moz, or a written manual SERP review |
| CPC / advertiser competition | **Not measured** | Keyword Planner (this is ad competition, not SEO difficulty) |
| Competitor traffic and backlinks | **Not measured** (Gemini quoted Similarweb ranks; treat as third-party estimates) | Third-party tools, always labelled "estimate" |
| User questions | **Hypotheses**, not observed queries | Search Console, autocomplete, People Also Ask, Reddit/Quora, support logs |
| Opportunity scores (0–100) | **Prioritisation heuristic** only | Re-score once real data exists |
| Traffic projections | **Illustrative scenarios**, low confidence | Replace with a real baseline after 3–6 months of Search Console data |
| Partnerships / backlinks | **None confirmed** | Real outreach |
| Official crawler and search docs | Verified from vendor docs (Dec 2026) | Recheck every quarter, see `sources.md` |

Rule: **never turn a score or a scenario into a "fact"** in a pitch, a README
or a page. Write "not measured" or "illustrative" next to it.


## Files in this folder

| File | What it holds | Main reader |
| --- | --- | --- |
| `README.md` | This index: goal, evidence boundary, status, owners | Everyone |
| `strategy.md` | Positioning, competitor gaps, intent clusters, language waves, URL plan, programmatic SEO gates, GEO/AEO/LLMO, crawler policy, AEO templates, PWA/ASO, open source, outreach pillars, measurement, traffic scenarios | Maintainer, engineering, growth |
| `keywords.md` | Target keywords by cluster and language (English, native script, transliteration), with the planned URL in Noor's scheme | Editorial, growth |
| `content-roadmap.md` | 12-month page plan (checkboxes), the 18 question categories, and ~120 user-question hypotheses | Editorial + scholar |
| `outreach.md` | Link and partnership prospects, launch channels, GitHub description and topics, competitor table | Growth |
| `sources.md` | Official docs and research URLs with confidence notes | Everyone |

How they connect:

```text
strategy.md  ──decides──▶ which clusters, languages, URLs, gates
   │
   ├──▶ keywords.md         (what each page targets)
   │       │
   │       └──▶ content-roadmap.md  (when, who writes, who reviews)
   │
   ├──▶ outreach.md         (who links, shares, cites)
   └──▶ sources.md          (why we believe each rule)
```


## Status: done in code vs what remains

The technical foundation is being built in the OpenSpec change
`openspec/changes/add-seo-geo-foundation/` (proposal, design, tasks,
spec `seo-discoverability`). When that change is archived, an ADR
(`docs/adr/0006-seo-metadata-and-crawler-policy.md`) records the decisions.
These docs do not repeat its details.

### Implemented in code (see `openspec/changes/add-seo-geo-foundation`)

- Absolute self-canonical on every public page (`metadataBase` from
  `NEXT_PUBLIC_SITE_URL`).
- Reciprocal `hreflang` for all 56 UI locales plus `x-default`. English has
  no prefix; other locales use `/{code}/...`.
- Localized title, description, Open Graph and Twitter tags, `og:locale`.
- JSON-LD: `Organization` + `WebSite` + `WebApplication` (free, price 0) on
  the home page; `BreadcrumbList` on surah and ayah pages; `FAQPage` on
  `/faq` (visible FAQ only).
- Split sitemaps: one core sitemap, plus one per tafseer language that lists
  only indexable ayah pages.
- Ayah pages: `index` only when that locale has tafseer for the ayah,
  otherwise `noindex, follow`. Login is `noindex`.
- `robots.ts` AI crawler policy: search crawlers allowed; **training
  crawlers allowed** (decision taken, see "Source conflicts" below).
- A short, factual `public/llms.txt` (marked experimental).
- `manifest.ts`: standalone, maskable icon, `lang`/`dir`, shortcuts (all
  surahs, Al-Fatihah). Already there before: service worker for offline
  reading, Open Graph image.

### Remaining work and owners

| Work | Owner | Notes |
| --- | --- | --- |
| Pick the production domain, set `NEXT_PUBLIC_SITE_URL`, one canonical host with 301s | Engineering + maintainer | No domain is decided. Don't write one into docs or code. |
| Verify domain in Google Search Console and Bing Webmaster Tools, submit sitemaps, enable IndexNow | Engineering | Check the Search Console "generative AI in Search" setting stays on |
| Check that no CDN "block AI bots" preset overrides `robots.txt` | Engineering | A WAF preset can silently return 403 to search bots |
| Server/CDN log monitoring for search and AI bots (status codes, 404s) | Engineering | Browser analytics can't see bots |
| Privacy-safe analytics events (see `strategy.md` §12) | Engineering + maintainer | Must update the privacy page in the same change (INVARIANT 4) |
| PWA install prompt after engagement, iOS Add-to-Home-Screen guide, localized manifest, shortcuts | Engineering | See `strategy.md` §10 |
| Public **sources / provenance page** and **AI recitation method + limits page** | Engineering + editorial + scholar | Highest trust signal for search and AI engines |
| Per-feature **language coverage matrix** (UI vs translation vs tafseer vs AI) | Engineering + editorial | Never claim 56 languages = 56 tafseers |
| Keyword Planner export for English and Bangla first, then wave 2 | Growth | Fill the blank volume columns in `keywords.md` |
| Manual SERP review per cluster and market | Growth | Record date, country, device, top 10 |
| All educational pages in `content-roadmap.md` | **Editorial author + qualified scholar reviewer** | AI may not write religious content |
| Native-language editors per locale wave | Editorial + maintainer | No machine-translated religious guides |
| Recitation model benchmark (error types, false positive / negative rates) | Engineering (ML) + Tajweed teacher | Needed before any "AI recitation checker" landing page |
| Outreach, community launches, GitHub README / topics | Growth + maintainer | See `outreach.md` |
| Quarterly recheck of crawler docs and Search Central updates | Growth | See `sources.md` |


## Source conflicts and decisions

Where the two reports disagree, this is what we decided or still need to
decide.

| Topic | Gemini | ChatGPT package | Decision |
| --- | --- | --- | --- |
| AI **training** crawlers (GPTBot, ClaudeBot, Google-Extended) | Allow | Template disallows | **Allow** (free, educational, text already public). One constant in `site-config.ts`, easy to flip. |
| First language wave | en, ar, id, bn, ur together | en + bn first, then id/ur/ar | **en + bn first** (Bangla tafseer is real today), then ar/id/ur when native reviewers exist |
| Ayah indexing gate | Index only ~300–600 ayahs with ≥ 400 words of verified commentary and ≥ 2 tafseers | Index only with "enough unique value" | Code uses **"tafseer exists in that locale"**. Gemini's stricter gate is a future option once Search Console shows thin-page problems. |
| URL scheme | `/{lang}/quran/{id}-{slug}/`, English at `/en/` | `/en/...`, native slugs per locale | Keep Noor's scheme: `/surah/[slug]`, English unprefixed, `/{code}/...` for others |
| Schema type for the app | `WebApplication` | `SoftwareApplication` | `WebApplication` (a subtype; it is a web app). Always include `offers.price = 0`. |
| `llms.txt` | Near-zero observed crawler use; optional | Experiment, no guarantee | Ship a short one, label it experimental, measure in logs |
| Core Web Vitals targets | Stricter internal targets (LCP ≤ 1.8 s, INP ≤ 120 ms, CLS ≤ 0.02) | Google thresholds (2.5 s / 200 ms / 0.1) | Google thresholds are the pass line; Gemini's are stretch goals for low-end Android |
| AI recitation inference | In-browser WASM first, server for Q&A | "Keep inference behind a server endpoint" | **On-device only** (INVARIANT 4). The server suggestion does not apply. |
| AI Q&A / "ask Quran" / RAG tutor | Recommended | Recommended with citations and no fatwas | **Open question for the maintainer.** INVARIANT 2 forbids AI-generated religious content. Only search/retrieval over verified sources is safe without a decision. |
| Language count | "20+ languages" in suggested README text | "57 languages" | Real number: **56 UI locales** and **77 translations** (`apps/web/src/config/languages.ts`) |

Other gaps found while checking the research against the repo:

- **Malay (`ms`) and Russian (`ru`) are not Noor UI locales.** Both reports
  list Malay as a wave 2–3 market and Gemini lists Russian. Adding them needs
  the `add-ui-language` skill first.
- The ChatGPT Hausa keyword "karatun Al-Qur'ani" (reading) was mapped to a
  slug meaning "learning" (`koyon-alqurani`). Native review needed.
- The ChatGPT package cites two different Google Play IDs for "Learn Quran
  Tajwid" (`com.bi.learnquran` and `com.greentech.quran`). Verify before
  quoting.
- Gemini's competitor numbers (Similarweb ranks, store downloads, GitHub
  stars) are third-party estimates from late 2026. Treat as directional only.


## How to keep these docs honest

- When real data arrives (Keyword Planner, Search Console), update the
  tables and write the source and date next to each number.
- When a page ships, tick it in `content-roadmap.md` and note the reviewer.
- When a vendor changes crawler rules, update `strategy.md` §8 and
  `sources.md`, then the constant in `apps/web/src/lib/seo/site-config.ts`.
- Keep each file under 600 lines. Split by topic if one grows.
