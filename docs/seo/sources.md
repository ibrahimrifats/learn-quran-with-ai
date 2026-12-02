# Sources

Part of `docs/seo/`. URLs and confidence notes collected by the two research
reports (retrieved around 2 Dec 2026). Recheck the official vendor docs
**every quarter**: crawler names, rules and Search Console features change
often.

Confidence levels:

- **High (official):** the vendor's own documentation about its own product.
- **Medium:** a product's own site or store listing about itself (claims, not
  audited facts), or an established industry publication.
- **Low:** third-party blogs, estimators and small studies. Use only as a
  hint; never as the basis for a rule.


## 1. Google Search (official, high)

| Topic | URL | What it supports |
| --- | --- | --- |
| AI features and your website | https://developers.google.com/search/docs/appearance/ai-features | AI Overviews / AI Mode use normal Search eligibility; no special schema or AI text file needed |
| Succeeding in AI search (May 2025) | https://developers.google.com/search/blog/2025/05/succeeding-in-ai-search | People-first content, technical basics |
| Optimising for generative AI in Search (May 2026) | https://developers.google.com/search/blog/2026/05/a-new-resource-for-optimizing | "AEO/GEO" is not a separate set of tricks |
| The AI search conversation (Dec 2026) | https://developers.google.com/search/blog/2026/12/the-ai-search-conversation | Context on AI search visibility (cited by Gemini) |
| Shared AI training control (Oct 2026) | https://developers.google.com/search/blog/2026/10/ai-training-control | Google backing an IETF AIPREF robots token, targeted 2027 |
| Search Console generative AI report | https://support.google.com/webmasters/answer/16984139 | AI Overviews / AI Mode impressions by page, country, device |
| AI report update (1 Dec 2026) | https://developers.google.com/search/blog/2026/12/search-generative-ai-insights | Clicks and CTR added; query groups and property groups rolling out |
| Search generative AI control | https://support.google.com/webmasters/answer/16908024 | Opt-out for AI features is separate from training controls |
| Google-Extended | https://developers.google.com/crawling/docs/google-extended | Controls some training / grounding uses; not Search indexing or ranking |
| Using generative AI content | https://developers.google.com/search/docs/fundamentals/using-gen-ai-content/ | Accuracy and value; avoid scaled low-value pages |
| Spam policies | https://developers.google.com/search/docs/essentials/spam-policies | Scaled content abuse, doorway pages, cloaking |
| JavaScript SEO basics | https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics | Render phases; server rendering helps non-Google crawlers |
| Canonicalisation | https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls | Redirects and `rel=canonical` are strong signals; sitemaps weaker |
| Localized versions (hreflang) | https://developers.google.com/search/docs/specialty/international/localized-versions | Reciprocal, self-referencing hreflang; no forced redirects |
| Build a sitemap | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap | 50,000 URLs / 50 MB per file; sitemap index; canonical URLs only |
| robots.txt intro | https://developers.google.com/search/docs/crawling-indexing/robots/intro | Robots controls crawling, not indexing; use `noindex` or auth |
| Faceted navigation | https://developers.google.com/crawling/docs/faceted-navigation | Avoid crawl traps from filters / search URLs |
| Title links | https://developers.google.com/search/docs/appearance/title-link | Title and H1 alignment |
| Snippets | https://developers.google.com/search/docs/appearance/snippet | Meta descriptions; display not guaranteed |
| Structured data gallery | https://developers.google.com/search/docs/appearance/structured-data/search-gallery | Eligibility varies; no guarantee |
| Software app structured data | https://developers.google.com/search/docs/appearance/structured-data/software-app | `SoftwareApplication` / `WebApplication` requirements |
| Organization | https://developers.google.com/search/docs/appearance/structured-data/organization | Site identity |
| Site name / WebSite | https://developers.google.com/search/docs/appearance/structured-data/site-name | Site name; no sitelinks search box expectation |
| Article | https://developers.google.com/search/docs/appearance/structured-data/article | Author, dates for guides |
| Breadcrumb | https://developers.google.com/search/docs/appearance/structured-data/breadcrumb | At least two items matching visible navigation |
| FAQPage | https://developers.google.com/search/docs/appearance/structured-data/faqpage | FAQ rich results limited (mostly government / health) |
| HowTo / FAQ changes (Aug 2023) | https://developers.google.com/search/blog/2023/08/howto-faq-changes | Background for the FAQ limitation |
| Core Web Vitals | https://developers.google.com/search/docs/appearance/core-web-vitals | p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 |
| Search Central updates | https://developers.google.com/search/updates | Doc change log (QA / discussion markup update Mar 2026, etc.) |
| Search Central news | https://developers.google.com/search/news | Announcements |
| Search Console | https://search.google.com/search-console/about | Verification, sitemaps, reports |
| Google Search Central community thread on `SoftwareApplication` `offers` | https://support.google.com/webmasters/thread/437218259 | A forum report that missing `offers` caused "invalid" items. **Medium**: forum, not docs. We include `offers.price = 0` anyway. |

## 2. Web platform (official, high)

| Topic | URL | What it supports |
| --- | --- | --- |
| Web Vitals | https://web.dev/articles/vitals | Metric definitions |
| TTFB | https://web.dev/articles/ttfb | ~800 ms "good"; diagnostic, not a Core Web Vital |
| Performance course | https://web.dev/learn/performance/ | Low-end device practices |
| PWA installation | https://web.dev/learn/pwa/installation | Install prompts differ by browser and platform |
| PWA assets and data | https://web.dev/learn/pwa/assets-and-data/ | Caching strategy, offline |
| iOS Add to Home Screen | https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios | iOS has no Chromium-style install prompt |
| Schema.org LearningResource | https://schema.org/LearningResource | Descriptive type; no Google rich result |


## 3. AI crawler documentation (official, high)

| Vendor | URL | Key points |
| --- | --- | --- |
| OpenAI | https://developers.openai.com/api/docs/bots | OAI-SearchBot (search), GPTBot (training), ChatGPT-User (user fetch) are separate. IP lists: `openai.com/searchbot.json`, `openai.com/gptbot.json`, `chatgpt-user.json` |
| Anthropic | https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler | ClaudeBot (training), Claude-SearchBot (search), Claude-User (user fetch). Crawl-delay supported. IP list referenced at `claude.com/crawling/bots.json` |
| Perplexity | https://docs.perplexity.ai/docs/resources/perplexity-crawlers | PerplexityBot (search, not foundation-model training), Perplexity-User (user fetch, generally ignores robots). IP lists `perplexity.ai/perplexitybot.json`, `perplexity.ai/perplexity-user.json`; WAF examples |
| Microsoft Bing | https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a | Crawl and index foundation also supports Copilot grounding |
| Bing IndexNow | https://www.bing.com/webmasters/help/URL-Submission-62f2860b | Notify engines of added / changed / removed URLs |

Rule: when a third-party bot directory disagrees with these pages, the
vendor page wins (e.g. some directories wrongly say blocking Claude-SearchBot
only stops training).


## 4. Keyword and analytics tooling (official, high)

| Tool | URL | Use |
| --- | --- | --- |
| Google Ads Keyword Planner | https://support.google.com/google-ads/answer/7337243 | Monthly searches and competition by location and language |
| Google Ads API historical metrics | https://developers.google.com/google-ads/api/reference/rpc/latest/GenerateKeywordHistoricalMetrics | Repeatable exports per geo and language |
| GA4 events | https://support.google.com/analytics/answer/9322688 | Event setup (only if a privacy review approves GA4) |


## 5. Quran data sources and licences

| Source | URL | Confidence | Note |
| --- | --- | --- | --- |
| Tanzil text licence | https://tanzil.net/docs/Text_License | High (licence) | Text must not be changed; attribution and link-back required |
| QuranEnc | https://quranenc.com/en/ | High for its own claims | Check each translation's licence and edition |
| Quran Foundation API | https://api-docs.quran.com/docs/api-reference/ | High | Text, translations, tafseer, audio, search; OAuth; keep secrets server-side |
| Quran Foundation quickstart | https://api-docs.quran.com/docs/quickstart/ | High | Security notes |
| Quranic Arabic Corpus | https://corpus.quran.com/documentation/ | High for dataset scope | Morphology, syntax, ontology; check terms before reuse |
| Quran.com support | https://quran.com/support | High for product claims | Free mission, features |


## 6. Competitor and market references (medium)

| Source | URL | Note |
| --- | --- | --- |
| Tarteel help centre | https://support.tarteel.ai/ | Free vs Premium features |
| Tarteel "can I use it free" | https://support.tarteel.ai/en/articles/12267535-can-i-use-tarteel-for-free | Premium gating of mistake detection |
| Tarteel App Store | https://apps.apple.com/us/app/tarteel-ai-quran-memorization/id1391009396 | Store rank / rating are store-reported |
| Tarteel × Quran.com partnership | https://tarteel.ai/blog/quran-com-and-tarteel-partnership-an-all-new-quran-com/ | Context on the two leaders working together |
| Learn Quran Tajwid (Play) | https://play.google.com/store/apps/details?id=com.bi.learnquran | Competitor CSV ID |
| Learn Quran Tajwid (Play, alt. ID) | https://play.google.com/store/apps/details?id=com.greentech.quran | Source CSV ID; **verify which is correct** |
| Learn Quran Tafsir (Play) | https://play.google.com/store/apps/details?id=com.bi.quran | Store listing |
| Quran Majeed | https://apps.apple.com/app/quran-majeed/id365557665 | Store listing |
| Muslim Pro | https://www.muslimpro.com/holy-quran-app/ | Feature page |
| Quranly | https://www.quranly.app/ | Official site |
| Quran Companion | https://qurancompanionapp.com/ | Official site |
| QuranWBW | https://quranwbw.com/ | Official site |
| QuranReflect | https://quranreflect.com/ | Official site |
| QuranicAudio | https://quranicaudio.com/ | Official site |
| Quran Central | https://qurancentral.com/ | Official site |
| Alim.org | https://www.alim.org/quran/ | Official site |
| KSU Electronic Mushaf | https://quran.ksu.edu.sa/index.php?l=en | Official site |
| Bayyinah TV | https://explore.bayyinahtv.com/quran/ | Course pages |
| Studio Arabiya | https://studioarabiya.com/courses/ | Course catalogue |
| Mishkah Academy | https://mishkahacademy.com/ | Official site |
| IslamicFinder Athan Academy (Play) | https://play.google.com/store/apps/details?id=com.islamicfinder.alif | Store listing |
| Quran for Android | https://github.com/quran/quran_android | Open-source repo |
| Awesome Islamic open-source apps | https://github.com/tarekeldeeb/awesome-islamic-open-source-apps | Directory and star counts (snapshot) |
| AppBrain: quran.com developer | https://www.appbrain.com/dev/quran.com/ | Install estimates (third-party) |
| Pew Research: global religious landscape 2010–2020 | https://www.pewresearch.org/religion/2025/06/09/how-the-global-religious-landscape-changed-from-2010-to-2020/ | 2020 baseline (Muslims ≈ 2.0 bn, 26%); dated, not a 2026 count |


## 7. Outreach prospects (official sites, fit inferred)

| Organisation | URL | Note |
| --- | --- | --- |
| IIUM | https://www.iium.edu.my/ | Prospect only |
| Islamic University of Madinah | https://iu.edu.sa/en-us | Prospect only |
| Al-Azhar e-learning | https://contact.azharegypt.edu.eg/ | Prospect only; contact route unverified |
| Islamic Foundation Bangladesh | https://islamicfoundation.gov.bd/ | Domain timed out during research |
| Product Hunt | https://www.producthunt.com/ | Launch channel |
| Hacker News | https://news.ycombinator.com/ | Launch channel |


## 8. Low-confidence references (hints only)

Used by the Gemini report. Do not base rules on them.

| Source | Topic | Why low |
| --- | --- | --- |
| Similarweb (quran.com competitors, Tarteel app analytics) — https://www.similarweb.com/website/quran.com/competitors/ | Global / country ranks, engagement, channel mix | Third-party estimates; totals withheld |
| Search Engine Journal on Claude bots — https://www.searchenginejournal.com/anthropics-claude-bots-make-robots-txt-decisions-more-granular/568253/ | Three-tier crawler comparison | Industry news (medium); vendor docs win |
| Brantial (GPTBot vs OAI-SearchBot log study) — https://brantial.ai/blog/gptbot-vs-oai-searchbot/ | `llms.txt` ≈ 0 bot hits; user-agent 404 rates | Small 3-site study |
| Presenc (ChatGPT-User) — https://presenc.ai/research/chatgpt-user-bot-what-it-means | Cited pages were long with tables | 9 pages; descriptive, not causal |
| Aiola, Druid Learning, Elementera, Okara, Oasy, Promptwatch, Ansvisor, GeoIPHub, CrawlerCheck | Crawler explainers | Vendor blogs; CrawlerCheck contradicts Anthropic on Claude-SearchBot |
| Canadian Quran Academy blog — https://canadianquranacademy.com/blog/quran-learning-apps/ | Tarteel downloads and Premium features | Review blog |
| Medium "best Muslim apps 2026" | App comparison | Personal blog |
| Core Web Vitals explainer blogs (several) | Thresholds | Repeat official web.dev data |
| previous.quran.com donations page | Legacy self-reported visit numbers | Old, self-reported |


## 9. Research packages (deleted after distillation)

- Gemini SEO/GEO report (Dec 2026). Not committed.
- ChatGPT research package `learn-quran-with-ai-seo-research-package.zip`
  (Dec 2026): report, GEO notes and 14 CSVs. Its keyword, question, competitor,
  link, roadmap and traffic data are carried into `keywords.md`,
  `content-roadmap.md`, `outreach.md` and `strategy.md`.
