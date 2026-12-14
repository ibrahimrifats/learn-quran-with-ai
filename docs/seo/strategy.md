# Strategy: search, AI answers and app discovery

Part of `docs/seo/`. Read `README.md` for the evidence boundary first: no
number in this file is a measured search volume, ranking or traffic figure.


## 1. Positioning

**One line:** a free, source-available place to *learn* the Quran: read it in
your language, understand it with verified sources, and practise recitation
and memorisation with on-device AI.

Do not position Noor as "another Quran reader" or "an AI chatbot". Quran.com
already owns reading and reference. Tarteel already owns AI memorisation
(partly paid). Noor wins on the **combination**:

1. **Truly free** learning tools, including recitation feedback and
   memorisation practice (INVARIANT 3).
2. **Private** recitation feedback: audio never leaves the device
   (INVARIANT 4). Few competitors can say this.
3. **Learning journeys** for beginners, adults and memorisers, not only a
   passive reader.
4. **Clear provenance**: every text, translation, tafseer and recitation
   shows its source, edition and licence.
5. **Language reach**: 56 interface languages and 77 translations, with an
   honest per-feature coverage table.
6. **Open, auditable code** (PolyForm Noncommercial, source-available). Say
   "source-available", not "open source", in public copy unless the licence
   changes.

Claims we must **not** make until we can prove them: recitation accuracy
numbers, "best", "replaces a teacher", full tafseer in every language, any
user count.


## 2. Competitive landscape and gaps

Full table in `outreach.md` §5. The strategic picture:

| Competitor | What they own | Where Noor can differ |
| --- | --- | --- |
| Quran.com | Free reference reader, translations, tafseer, audio, search, big brand. Reference-first, not pedagogy-first. | Guided beginner paths, free private recitation feedback, memorisation practice, coverage matrix |
| Tarteel | AI follow-along and memorisation. Mistake detection, hidden-verse mode, goals and error history are **behind Premium** (per its help centre, Dec 2026). Native app install needed. | Same core practice free, in the browser (PWA), with published limits of the model |
| Quran Majeed, Muslim Pro | Broad mobile Muslim apps | Focused learning depth, source transparency |
| Learn Quran Tajwid, Quran Companion, Quranly | Structured lessons / habits inside app stores | Web-indexable learning content + installable PWA |
| QuranEnc, Tanzil | Verified text and translation sources | Partners and data sources, not rivals. Pair their text with practice tools |
| QuranWBW, Quranic Arabic Corpus | Word-by-word and morphology depth | Beginner-friendly explanations linked to verses (once word data is licensed) |
| Bayyinah, Studio Arabiya, Mishkah, teacher marketplaces | Paid teacher-led courses | Free practice *between* lessons. Never claim to replace a teacher |
| Arabic portals (Islamweb, SurahQuran, HolyQuran.net) | Strong Arabic search authority | Interactive learning; Arabic pages need tafseer, i'rab, vocabulary to add value |
| Indonesian / South Asian readers (TafsirWeb, Quran411) | Local reading/tafsir | Low-data PWA, practice tools, native-language learning paths |

### Gaps worth validating (from both reports)

| Gap | Planned page | Priority | Must be true first |
| --- | --- | --- | --- |
| Free, transparent recitation feedback | `/ai-quran-recitation-checker` + `/how-ai-recitation-feedback-works` | P0 | Public benchmark, supported error types, known failure cases, Tajweed teacher review |
| Beginner path with progress | `/learn-quran-for-beginners` | P0 | Teacher-reviewed lesson order; no "learn in N days" promise |
| Honest language coverage | `/languages` | P0 | Matrix of UI / translation / tafseer / AI support per language |
| Bangla tafseer with edition provenance | `/bn/tafsir` | P0 | Edition, author, translator, licence, reviewer recorded |
| Quranic Arabic linked to real verses | `/quranic-arabic` | P1 | Licensed morphology data, cited, ambiguity explained |
| Offline-first on low-cost Android | `/install` | P1 | Real low-memory device tests |
| Source-available auditability | `/open-source` (or a section of `/sources`) | P1 | Separate code licence from data licences |
| Source-grounded Q&A ("ask the Quran") | `/ask-quran` | P0 in research, **blocked** | Maintainer decision vs INVARIANT 2; no generated answers, no fatwas |
| Vocabulary / root search | `/quran-vocabulary`, `/quran-search` | P1 | Feature built with licensed data |
| Families and children | `/learn-quran-for-kids` | P2 | Safeguarding and privacy design first |
| Teacher workflows | `/for-quran-teachers` | P2 | Teacher interviews and consent model first |


## 3. Intent clusters → page archetypes

Each cluster maps to one product capability so pages support, not cannibalise,
each other.

| Cluster | Example queries | Intent | Page archetype | Noor URL (planned unless marked) |
| --- | --- | --- | --- | --- |
| Core learning | learn Quran, learn Quran online, learn Quran with AI | Informational / tool-seeking | Pillar hub | `/learn-quran`, `/learn-quran-online` |
| Beginner | learn Quran for beginners, how to learn Quran, Noorani Qaida | Informational | Step-by-step pillar guide | `/learn-quran-for-beginners` |
| Reading | read Quran online, Quran with translation, Quran Arabic text | Navigational / free tool | Reader and surah index | `/surah` (**exists**), `/surah/[slug]` (**exists**), `/juz/[n]` (**exists**) |
| Understanding / tafseer | understand Quran, Quran meaning, tafsir in Bangla | Informational | Guide + tafseer hub | `/understand-quran`, `/bn/tafsir`, `/translation-vs-tafsir` |
| Quranic Arabic | Quranic Arabic, Quran vocabulary, root words, grammar | Educational | Pillar + lesson pages + lookup tool | `/quranic-arabic`, `/quran-vocabulary`, `/quran-grammar` |
| Tajweed / recitation | learn tajweed, makharij, recitation practice | Informational + practice | Rule guides + practice tool | `/learn-tajweed`, `/quran-recitation-practice` |
| Recitation AI | AI Quran recitation checker, check recitation online | Commercial investigation / tool | Feature landing + method page | `/ai-quran-recitation-checker` |
| Memorisation | how to memorize Quran, hifz revision, hide verses | Informational + tool | Method guide + memorise mode | `/how-to-memorize-quran`, `/quran-revision` |
| App discovery | free Quran learning app, Quran app offline | Commercial investigation | Product landing + install guide | `/free-quran-learning-app`, `/install` |
| Questions | how to learn Quran without a teacher | AEO / People Also Ask | Q&A page or FAQ block | `/faq` (**exists**), `/questions/[slug]` |
| Trust | Quran translation sources, is AI accurate | Evaluative | Methodology pages | `/sources`, `/how-ai-recitation-feedback-works` |

Rules:

- One page per distinct intent. Close variants ("how to learn Quran",
  "learn Quran for beginners") share one page.
- Tool pages need real explanatory HTML text around the tool, not only an
  interactive widget.
- Don't build a page for a feature that doesn't exist yet. Check the reader
  modes (`read`, `ai`, `memorize` in `src/lib/reader/reader-types.ts`) and
  ship the page with the feature.


## 4. Countries and language waves

The two reports agree on the markets and differ on timing. Decision: start
small and native-reviewed. A translated menu is not a localized page.

| Wave | Languages (Noor code) | Markets | Why | Gate to start |
| --- | --- | --- | --- | --- |
| 1 | English (`en`), Bangla (`bn`) | US, UK, CA, AU, global diaspora; Bangladesh, India (West Bengal) | English is the global discovery layer. Bangla tafseer exists today | Author + scholar reviewer per page; Bangla native editor |
| 2 | Arabic (`ar`), Indonesian (`id`), Urdu (`ur`) | Saudi Arabia, Egypt, UAE, Qatar; Indonesia; Pakistan, India | Very large audiences, strong native-search habits | Native editor + Islamic-studies reviewer per language; verified tafseer source if tafseer pages are planned |
| 3 | Turkish (`tr`), French (`fr`), German (`de`); Malay (**not a Noor locale yet**) | Turkey; France, Canada, Belgium; DACH; Malaysia | Diaspora and European learners; distinct terminology | Add `ms` via `add-ui-language` first; native QA |
| 4 | Hindi (`hi`), Hausa (`ha`), Swahili (`sw`), Spanish (`es`), Tamil (`ta`), others | India, Nigeria/Niger, East Africa, Spanish-speaking markets | Expansion | Choose by Search Console impressions + available reviewers |

Market notes to keep:

- **Bangladesh / India:** test Bangla script, "Banglish" transliteration and
  English separately. Spelling variants: কুরআন / কোরআন. Separate
  তিলাওয়াত (recitation), তাজবিদ (tajweed), হিফজ (hifz), অনুবাদ (translation).
- **Pakistan / India:** Urdu script, Roman Urdu and Hindi are different
  intents. Never merge scripts into one URL.
- **Arabic markets:** four layers of query: Modern Standard Arabic
  (تعلم القرآن الكريم), everyday phrasing (كيف احفظ القرآن بسرعة), classical
  terms (إعراب القرآن، معاني مفردات القرآن، أسباب النزول), and Latin
  transliteration (hifz quran, quran tajwid). A plain translation adds nothing
  here; value needs tafseer, i'rab and vocabulary.
- **Indonesia vs Malaysia:** different words: *hafalan* (id) vs *hafazan*
  (ms), *tahfiz*, *tajwid*. Separate locales and editors.
- **South Asia script support:** learners expect IndoPak (13/15/16-line)
  script as well as Uthmani. Gemini also flags Warsh / Qaloon for North and
  West Africa. Product decision, not SEO.
- **Turkey / Germany / France:** native editorial quality and correct
  religious terms (Diyanet-familiar Turkish; *Koran* vs *Quran* in German by
  real query data; *Coran* in French).
- **Nigeria / East Africa:** low-bandwidth Android first; native Hausa and
  Swahili review.

Country × language detail and native keyword seeds: `keywords.md` §3–4.


## 5. URL architecture (mapped onto Noor)

One domain, language subfolders (never subdomains or ccTLDs: they split link
equity and need separate `robots.txt`). This is already how Noor works.

**Current routes** (`apps/web/src/app/[locale]/`):

| Route | English URL | Other locales | Indexing |
| --- | --- | --- | --- |
| Home | `/` | `/{code}` | index |
| Surah index | `/surah` | `/{code}/surah` | index |
| Surah | `/surah/[slug]` | `/{code}/surah/[slug]` | index (114 per locale) |
| Ayah | `/surah/[slug]/[ayah]` | `/{code}/surah/[slug]/[ayah]` | index only if tafseer exists in that locale |
| Juz | `/juz/[n]` | `/{code}/juz/[n]` | index |
| FAQ | `/faq` | `/{code}/faq` | index |
| Privacy | `/privacy` | `/{code}/privacy` | index |
| Support, login | `/support`, `/login` | prefixed | login `noindex` |

**Planned routes** from the research, mapped to the same scheme (English
unprefixed, `/{code}/...` for the rest, no trailing slash):

| Research idea | Noor URL | Notes |
| --- | --- | --- |
| `/learn-quran/` | `/learn-quran`, `/bn/learn-quran` | Pillar hub |
| `/learn-quran-for-beginners/` | `/learn-quran-for-beginners`, `/bn/learn-quran-for-beginners` | P0 |
| `/read-quran-online/`, `/quran/`, `/bn/quran/` | Use the existing `/surah` index (+ optional landing copy) | Don't create a duplicate reader URL |
| `/quran/[surah]/[ayah]/` | `/surah/[slug]/[ayah]` (**exists**) | |
| `/tafsir/`, `/bn/tafsir/` | `/tafsir`, `/bn/tafsir` | Hub listing tafseer editions and coverage |
| `/translation-vs-tafsir/` | `/translation-vs-tafsir` | |
| `/quranic-arabic/`, `/quran-vocabulary/[root]` | `/quranic-arabic`, `/quran-vocabulary`, `/quran-vocabulary/root/[root]` | Needs licensed morphology data |
| `/quran-grammar/[topic]` | `/quran-grammar/[topic]` | |
| `/memorize-quran/`, `/quran-revision/` | `/how-to-memorize-quran`, `/quran-revision` | Link into memorise mode |
| `/ai-quran-recitation-checker/` | `/ai-quran-recitation-checker` | After benchmark |
| `/how-ai-recitation-feedback-works/` | `/how-ai-recitation-feedback-works` | Trust page |
| `/quran-search/` | `/search` or `/quran-search` | Tool page indexed; `?q=` results `noindex` |
| `/questions/[slug]` | `/questions/[slug]` | Only for distinct intents |
| `/sources/`, `/methodology/`, `/scholarly-review/` | `/sources` (one page, sections for review policy and AI limits) | P0 trust page |
| `/install/` | `/install` | PWA guide per platform |
| `/languages/` | `/languages` | Coverage matrix |
| `/open-source/` | `/open-source` | Or a section of `/sources` |

**Slug language (open decision).** Research suggested native-script or
native-language slugs per locale (e.g. `/bn/quran-shikha`,
`/ar/taallum-al-quran-lilmubtadiin`). Noor today uses the **same slug in every
locale** (`/bn/surah/al-mulk`), which keeps one route file and a simple
`hreflang` set. Recommendation: keep one shared English slug per page; the
title, H1 and content carry the native keyword. Revisit only if Search Console
shows native slugs matter.

Other rules:

- Reader preferences (reciter, font, theme, translation) stay in client state
  or CSS (`data-reader-*`), never in indexable query parameters.
- Never redirect by IP or browser language. Keep the visible language switcher.
- Private screens (account, progress, notes, session reports) are never
  indexable and stay behind auth.
- Real 200 / 301 / 404 status codes; no soft 404s.


## 6. Programmatic SEO quality gates

Noor could expose ~350,000 ayah URLs (6,236 × 56). Indexing thin copies risks
Google's "scaled content abuse" policy and wastes crawl budget. Every
generated template must pass a gate before it enters a sitemap.

| Page type | Scale per locale | Index rule | Must contain |
| --- | --- | --- | --- |
| Surah | 114 | Index | Verified Arabic text, attributed translation, audio, revelation context, links to ayahs and practice |
| Ayah | up to 6,236 | **Index only with tafseer in that locale** (implemented). Future stricter option: ≥ 2 verified tafseers and substantial commentary for famous ayahs (2:255, 2:286, 112) | Exact text, translation edition, tafseer with source, practice link |
| Juz | 30 | Index | Text, translation, navigation |
| Root word | ~1,600–1,800 roots | Index the most frequent first; gate rare roots | Root letters, meaning range, frequency, derived forms, example ayahs, dataset citation |
| Vocabulary lesson | 100–300 | Index | Frequency group, examples, audio, practice |
| Grammar guide | 40–80 | Index | Rule, table, ≥ 3 annotated verse examples, reviewer |
| Topic study (patience, mercy…) | 80–150 | Index only if human-edited and reviewed | Method for choosing verses, full context, no decontextualised quotes |
| Translation comparison | 114 or key ayahs | `noindex` or canonical to surah unless it adds real comparative analysis | Translator metadata, rights to show each translation |
| Q&A | 150–400 | Index only distinct intents | Direct answer, citations, reviewer |
| Search results, filters | unbounded | `noindex` | — |
| Personal data | — | Private, auth only | — |

Pipeline for any generated page:

1. Licensed source dataset with version or checksum.
2. Canonical verse / word identifier.
3. Edition metadata (translator, tafseer author, language).
4. Automated completeness checks.
5. Scholar / editor review for anything about meaning.
6. Preview, then index gate.
7. Monitor indexing, clicks, engagement in Search Console.
8. Prune or merge pages that earn nothing after a fair period.

Each source has its own licence (e.g. Tanzil forbids changing the text and
requires attribution and a link). Check each one before publishing.


## 7. GEO / AEO / LLMO: evidence vs myth

GEO = generative engine optimisation, AEO = answer engine optimisation,
LLMO = large language model optimisation. Google says (May 2026 guidance)
these are **not** a separate bag of tricks: AI Overviews and AI Mode use the
normal Search index and quality systems.

| Technique | Status | What we know |
| --- | --- | --- |
| Server-rendered HTML, crawlable links, fast pages | **Evidence-based** | AI search bots and user fetchers mostly don't run JavaScript. Noor's pages are static/server-rendered (INVARIANT 6). |
| Being indexed and ranked in Google / Bing | **Evidence-based** | Google AI features and Bing Copilot ground on their search indexes |
| Separate robots rules for search vs training bots | **Evidence-based** | OpenAI, Anthropic, Perplexity document distinct agents. Blocking training doesn't block search. |
| Not letting a CDN "block AI scrapers" preset 403 search bots | **Evidence-based** | Common silent failure; check logs |
| Clear definitions, consistent names, explicit sources | **Best practice** | Helps both readers and extraction systems |
| Accurate structured data | **Best practice** | Clarifies entities. Google: no special schema for AI features; no rich-result guarantee |
| `llms.txt` | **Experimental** | Google says no special AI files needed; one log study saw near-zero bot requests for it. We ship a short one anyway. |
| Fixed word counts, FAQ markup, "answer boxes" to get cited | **Myth / unproven** | Small descriptive studies only; no causal evidence |
| "GEO score" tools, guaranteed AI citation | **Myth** | Citations vary by model, query, language, region, user |

Strongest real signal for a religious-education site: a **provenance
system**. For every asset store and show:

- Quran text source and version/checksum.
- Translation title, translator, publisher, licence.
- Tafseer title, author, edition, language.
- Reciter and recitation edition.
- Morphology dataset and known ambiguities.
- Reviewer name/role and review date (for explanations).
- AI model version, supported tasks and languages, evaluation method,
  error rates, known limits, and a plain statement that feedback is
  educational, not a fatwa and not a replacement for a qualified teacher.
- A correction / report path for users and scholars.


## 8. Crawler policy matrix

Implemented in `apps/web/src/app/robots.ts` via `src/lib/seo/site-config.ts`
(see `openspec/changes/add-seo-geo-foundation`). Recheck vendor docs every
quarter (`sources.md`).

| Vendor | Agent | Purpose | Obeys robots.txt | Noor policy |
| --- | --- | --- | --- | --- |
| Google | Googlebot | Search, AI Overviews, AI Mode | Yes | Allow. Verify by reverse DNS. |
| Google | Google-Extended | Token for Gemini training / grounding outside Search. Does **not** affect Search or AI Overviews. | Yes (token) | Allow (training decision) |
| Google | Search Console "generative AI" setting | Separate opt-out for AI features in Search | — | Keep enabled |
| OpenAI | OAI-SearchBot | ChatGPT Search index and citations | Yes (~24 h lag) | Allow |
| OpenAI | GPTBot | Model training | Yes | Allow (training decision) |
| OpenAI | ChatGPT-User | Fetch triggered by a user | May not apply | Public pages fetchable; watch logs for 404s |
| Anthropic | Claude-SearchBot | Claude search indexing | Yes | Allow. Blocking it **does** reduce Claude search visibility (some third-party directories wrongly say otherwise). |
| Anthropic | Claude-User | Fetch triggered by a user | Yes (per Anthropic) | Allow |
| Anthropic | ClaudeBot | Model training | Yes (supports Crawl-delay) | Allow (training decision) |
| Perplexity | PerplexityBot | Perplexity search; not used for foundation-model training | Yes (~24 h lag) | Allow |
| Perplexity | Perplexity-User | Fetch triggered by a user | Generally ignores | Public pages fetchable |
| Microsoft | Bingbot | Bing and Copilot grounding | Yes | Allow; use IndexNow |

The code's training list also includes `Applebot-Extended` (Apple) and
`CCBot` (Common Crawl), handled by the same constant.

Always disallowed for everyone: the paths in `PRIVATE_PATHS`
(`/api/`, `/monitoring`) and private/auth routes.

Notes:

- **Decision taken: allow training crawlers.** Gemini recommended allowing
  for reach; ChatGPT's template disallowed GPTBot and ClaudeBot. Search
  visibility is controlled by the *search* bots either way, so this is a
  values choice, not an SEO one. Flip the constant if governance changes.
- A User-Agent can be faked. If a WAF allowlists bots, match against the
  vendor's published IP lists (OpenAI `searchbot.json` / `gptbot.json`,
  Anthropic `bots.json`, Perplexity `perplexitybot.json`).
- `robots.txt` is not security. Private data needs auth.
- Watch the IETF AIPREF work: Google said (Oct 2026) it is backing a shared
  robots.txt AI-training token, targeted for 2027. Adopt when standardised.


## 9. AEO page templates

Use these for every educational page. Each page also shows author, reviewer,
review date and sources.

**"What is …?"** (e.g. What is tajweed?)
1. Self-contained definition in the first paragraph (about 40–55 words).
2. Why it matters for a learner.
3. Arabic root or term breakdown where useful.
4. Cited Quran reference (surah:ayah, translation edition).
5. Common misunderstanding.
6. 3–4 visible FAQs and related links.

**"How to …?"** (e.g. How to memorise the Quran)
1. Two-sentence answer: the method and a realistic study cadence (no fixed
   "in N days" promise).
2. Prerequisites.
3. Numbered steps (H2/H3).
4. Practice: a direct link into the Noor tool (reader, memorise mode,
   recitation practice).
5. Common mistakes.
6. When to ask a qualified teacher.
7. Sources.

**"Why does …?"**
1. The main linguistic, historical (asbab al-nuzul) or teaching reason in
   sentence one, attributed to a named source.
2. Classical references and linked verses.
3. Where scholars differ.

**"Difference between …?"** (e.g. translation vs tafseer; Quranic Arabic vs
Modern Standard Arabic)
1. One-sentence contrast.
2. Definition of each.
3. Comparison table (scope, grammar, beginner priority, examples).
4. Examples with sources.
5. Overlaps and scholarly differences.

Religious limits for all templates: no fatwas, no AI-written explanations,
contested topics point to qualified scholars.

Structured data per template (helpers exist in `src/lib/seo/json-ld.ts`):
`Article` or `LearningResource` + `BreadcrumbList`; `FAQPage` only when the
FAQ is visible on the page. Don't expect FAQ rich results: Google limits them
mostly to government and health sites.


## 10. PWA discoverability and ASO

Noor is an installable PWA (`apps/web/src/app/manifest.ts`, service worker in
`public/sw.js`). Pitch it as instant, small and offline: no large native
download, which matters on low-storage Android phones.

### Manifest (current → next)

State as of the `add-seo-geo-foundation` change (check `manifest.ts` for the
latest):

| Field | Today | Next step |
| --- | --- | --- |
| `name`, `short_name`, `description`, `lang`, `dir` | English only (manifest is outside `[locale]`) | Consider per-locale manifests if install UI in the user's language matters |
| `display`, `start_url`, `scope`, `id` | standalone, `/` | OK |
| Icons | 192, 512, maskable 512 | OK; check `apple-touch-icon` |
| `categories` | education, books, lifestyle | OK |
| `shortcuts` | All surahs, Al-Fatihah | Later: "Continue reading" and "Memorise" (need per-user state, so client-side) |
| `screenshots` | none | Add narrow + wide screenshots (Chrome richer install UI) |

### Install prompts

- **Android / desktop Chromium:** catch `beforeinstallprompt`, and show our
  own install button **only after an engagement milestone** (for example
  finished one surah session, used memorise mode, or third visit). Never on
  first load, never above the verses (it would hurt CLS and trust).
- **iOS Safari:** no install prompt exists. Show a small, dismissible guide:
  Share → Add to Home Screen, after the same milestone. Remember dismissal.
- Track: install CTA shown, clicked, `appinstalled`, and launches in
  `display-mode: standalone`. Installs are not active users; track retention
  separately.
- A `/install` page explains install per platform (also a search target:
  "Quran learning app offline", "install Quran PWA on iPhone").

### App stores (only if a store build is ever made)

If a Trusted Web Activity (Android) or a store wrapper is built later:

- Title: brand + main use, e.g. "Noor – Learn Quran, Recite & Memorize".
- Short description: free, no ads, offline, private recitation feedback.
- Keywords / description terms: learn Quran, Quran with translation, tajweed
  practice, hifz, memorise Quran, Quran in [language], offline Quran.
- Localize the listing for wave 1–2 languages (en, bn, ar, id, ur).
- Screenshots: reader with translation, recitation feedback, memorise mode,
  language list. Caption each in the store language.
- Never imply features that are not free (INVARIANT 3), never show ratings we
  don't have.
- Store competition is crowded (Quran.com apps, Tarteel, Quran Majeed, Muslim
  Pro, Learn Quran Tajwid). The web + PWA is the primary channel; a store
  build is optional distribution.


## 11. Open-source / GitHub growth

Details and copy in `outreach.md` §3–4. Summary:

- A README that shows: live demo, screenshots, feature matrix (available /
  beta / planned), language coverage, source and licence provenance, AI scope
  and limits, privacy notes, how to contribute translations and reviews.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue templates,
  "good first issue" labels for UI translation, device testing, accessibility
  and data validation.
- GitHub Discussions (localization, text verification, roadmap) and tagged
  releases with changelogs.
- Keep the code licence separate from the Quran text, translation, tafseer,
  audio and model licences.
- Launches on Show HN, Product Hunt and relevant communities test interest;
  they are not a substitute for educational trust.


## 12. Measurement stack and KPIs

Privacy first: any analytics added must be described in
`apps/web/src/app/[locale]/privacy/page.tsx` in the same change
(INVARIANT 4). Prefer a privacy-friendly, cookie-light tool. Never send raw
audio, recitation results tied to a person, notes, or personal questions.

| Tool | Measures reliably | Needs estimation / manual work |
| --- | --- | --- |
| Google Search Console | Indexed pages, impressions, clicks, CTR, position by query / page / country / device; CWV field data; generative-AI performance report (clicks and CTR added 1 Dec 2026; query groups rolling out) | Split of classic results vs AI Overviews per keyword |
| Bing Webmaster Tools + IndexNow | Bing/Copilot indexing, backlinks | Copilot citation share (manual sampling) |
| Analytics (privacy-safe) | Landing pages, language, returning visitors, install events, AI referrers (chatgpt.com, perplexity.ai, claude.ai, gemini.google.com) | Native AI apps strip referrers (counted as direct) |
| CDN / server logs | Status codes and hit counts per bot (Googlebot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot) | Citations nobody clicked |
| Third-party rank tools | Top 3 / 10 / 100 keyword counts, referring domains | Their traffic numbers are estimates; calibrate to Search Console |
| Manual AI citation tests | Monthly fixed prompt set: record query, locale, date, model, cited URL | Very noisy; never treat a small sample as a ranking |

### Event taxonomy (proposal; no personal data in parameters)

| Event | When | Parameters |
| --- | --- | --- |
| `reader_open` | Reader opened | locale, entry_page, device_class |
| `translation_change` | Translation picked | translation_id, locale |
| `audio_start` | Recitation audio starts | reciter_id, surah_id |
| `practice_start` | AI practice session starts | mode (`ai` / `memorize`), locale |
| `recitation_feedback_view` | Feedback summary shown | model_version, feedback_type |
| `tafseer_open` | Tafseer sheet opened | locale, tafseer_id |
| `install_cta_view` / `install_cta_click` | Our install UI shown / clicked | platform, browser |
| `pwa_install` | `appinstalled` fired | platform, locale |
| `standalone_launch` | Opened in standalone mode | platform |
| `lesson_complete` | Future lesson done | lesson_id, locale |

### KPIs

- **SEO:** indexed canonical pages; impressions, clicks, CTR, position by
  country and language; non-brand vs brand query mix; AI-feature
  impressions and clicks where reported.
- **Product:** organic landing → first practice session; practice
  completion; 7-day and 30-day return; install rate by OS and browser.
- **Trust / quality:** share of pages with full source metadata; scholar
  review completion; correction reports and time to fix; recitation model
  false-positive / false-negative rates on a held-out set; accessibility and
  performance regressions.
- **Performance (Core Web Vitals, p75 field data):** LCP ≤ 2.5 s,
  INP ≤ 200 ms, CLS ≤ 0.1 (Google "good"). Stretch goals on low-end Android
  (Gemini): LCP ≤ 1.8 s, INP ≤ 120 ms, CLS ≤ 0.02. TTFB ≤ 800 ms is a
  diagnostic, not a Core Web Vital. See the `performance` skill (`audit` mode).


## 13. Backlink and outreach pillars

Quality over volume. No paid links, PBNs, link exchanges, automated guest
posts, directory spam or anchor-text games. Prospects in `outreach.md`.

| Pillar | What we offer | Priority | Difficulty |
| --- | --- | --- | --- |
| Islamic schools, weekend madrasahs, mosques, Muslim student associations | Free classroom use, printable plans, workshop | P0 | Medium |
| Developer / open-source publications (dev.to, Hashnode, Arabic NLP groups) | Write-ups: RTL typography, low-end Android INP, on-device speech, caching for millions | P0 | Low–medium |
| Universities (Arabic, Islamic studies, speech research) | Review of content, reproducible recitation benchmark, open frequency data | P1 | High |
| Curated directories (awesome-lists, digital library resource pages) | Honest listing | P1 | Low |
| Language communities | Credited native editors and reviewers | P1 | Medium |
| Muslim media and education blogs | A specific, useful story; never a paid link | P2 | Medium |

**Original-research ideas (Gemini) that earn citations**, if the data and
licences allow: an open Quranic word-frequency dataset (which words cover
what share of the text, for beginners), and a yearly "Quran web
accessibility benchmark" (page weight, offline support, script legibility on
slow networks). Both need careful sourcing and review before publishing.


## 14. Traffic scenarios (ILLUSTRATIVE ONLY)

These are planning ranges from the ChatGPT package. They are **not a
forecast**: no domain, baseline, backlink profile or real volume existed. They
assume reviewed content is published and indexed. "Visitors" are monthly
organic visitors, not monthly active users and not installs.

| Scenario | Month | Indexed quality pages | Monthly organic visitors | New PWA installs / month |
| --- | --- | --- | --- | --- |
| Conservative | 6 | 30–80 | 50–500 | 20–150 |
| Conservative | 12 | 80–180 | 300–3,000 | 100–900 |
| Conservative | 24 | 250–500 | 3,000–20,000 | 900–6,000 |
| Conservative | 36 | 400–800 | 8,000–50,000 | 2,400–15,000 |
| Moderate | 6 | 60–150 | 100–1,000 | 30–300 |
| Moderate | 12 | 150–350 | 1,000–10,000 | 300–3,000 |
| Moderate | 24 | 500–1,000 | 10,000–80,000 | 3,000–24,000 |
| Moderate | 36 | 800–1,500 | 30,000–250,000 | 9,000–75,000 |
| Aggressive | 6 | 100–250 | 300–3,000 | 90–900 |
| Aggressive | 12 | 250–600 | 5,000–25,000 | 1,500–7,500 |
| Aggressive | 24 | 800–1,600 | 40,000–200,000 | 12,000–60,000 |
| Aggressive | 36 | 1,200–2,500 | 100,000–600,000 | 30,000–180,000 |

Gemini ran a separate simulation with much larger numbers (millions of
visits by month 24–36). It counts Noor's thousands of surah/ayah URLs per
locale as "indexed pages", so it is not comparable and is **not** carried
over. Both reports agree on what each scale needs:

| Monthly users | What must be true |
| --- | --- |
| 10,000 | Core pages indexed, one or two strong language clusters, practice works, first community and launch links |
| 100,000 | Several reviewed locale clusters, steady top-10 rankings, a working install/return loop, Ramadan demand captured |
| 1,000,000 | Recognised brand in several countries (e.g. Bangladesh, Indonesia, Pakistan, Egypt, US/UK), trusted citations, partners, strong non-search channels |
| 10,000,000 | A distribution strategy (schools, institutions, WhatsApp/community sharing, possibly stores). SEO alone is not a credible plan. |


## 15. Mistakes to avoid

1. Inventing search volumes or turning scores into demand.
2. Treating ad competition (CPC) as SEO difficulty.
3. Thin multilingual pages: a translated menu is not a localized page.
4. Saying "56 languages" as if it meant 56 tafseers or 56 AI languages.
5. Publishing AI-written explanations, tafseer or fatwas (INVARIANT 2).
6. Overclaiming recitation accuracy; claiming AI grants an ijazah.
7. Ignoring per-source licences.
8. Indexing bare ayah pages at scale.
9. Content only visible after JavaScript.
10. Using `robots.txt` as security.
11. CDN bot-blocking presets that 403 search bots.
12. Launching many languages before reviewers exist.
13. Buying links or spamming directories.
14. Counting installs as active users.
15. Adding infrastructure before measuring load (see `docs/architecture.md`).
