# Content roadmap (12 months)

Part of `docs/seo/`. Keywords per page are in `keywords.md`; URL rules in
`strategy.md` §5; page templates in `strategy.md` §9.

## Rules for every page

- **Needs author + reviewer.** Every page below needs a **human author** and
  a **qualified reviewer** (Islamic-studies scholar, Tajweed teacher or
  native-language Islamic educator, as fits the topic). AI must not write
  religious content (INVARIANT 2). Show author, reviewer, review date and
  sources on the page.
- Only verified, licensed sources for any Quran text, translation, tafseer or
  audio quoted on the page (INVARIANTS 1–2).
- Localized pages are written natively, never machine-translated.
- No fixed "learn in N days" promises, no "best method" claims, no claim that
  AI replaces a teacher or grants an ijazah, no fatwas.
- Ship a page only when the feature it describes works. Check feature status
  first.
- Months are relative to the start of editorial work. Cadence is a target,
  not a quota: a reviewed page late is better than an unreviewed page on time.
- New UI text goes to `en.json` first (INVARIANT 10).

Legend per item: target keyword · language · intent · owner note.


## Month 0–1: trust foundation (before guides)

These pages make every later page more credible to readers, Google and AI
engines.

- [ ] **Sources and provenance** — `/sources`
  - Lists Quran text source, every translation (translator, publisher,
    licence), tafseer editions, reciters, datasets, correction contact.
  - keyword: "Quran translation sources" · en · trust · engineering +
    editorial; **needs author + reviewer**
- [ ] **Language coverage** — `/languages`
  - Matrix: UI language vs Quran translation vs tafseer vs AI recitation.
    Honest: 56 UI locales, 77 translations, tafseer only where it exists.
  - keyword: "Quran in multiple languages" · en (then localized) · info ·
    engineering + editorial; **needs author + reviewer**
- [ ] **How AI recitation feedback works** — `/how-ai-recitation-feedback-works`
  - On-device processing (audio never uploaded), what is detected, what is
    not, supported recitation style(s), benchmark method and error rates,
    known failure cases, "educational, not a teacher or ijazah".
  - keyword: "is AI Quran recitation checking accurate" · en · evaluative ·
    ML + Tajweed teacher; **needs author + reviewer**
- [ ] **Install Noor** — `/install`
  - Android/desktop install, iOS Share → Add to Home Screen, offline reading,
    storage use.
  - keyword: "offline Quran learning app", "install Quran PWA on iPhone" · en ·
    tool · engineering; **needs author + reviewer** (light review)


## Months 1–3: English pillars

### Month 1

- [ ] **Learn Quran for Beginners: a step-by-step starting path** —
  `/learn-quran-for-beginners`
  - Alphabet → harakat → joined letters → short surahs → feedback;
    prerequisites; practice plan. Links: home, learn-to-read, tajweed, reader.
  - keyword: learn Quran for beginners · en · info · P0; **needs author +
    reviewer**
- [ ] **Read the Quran online free: Arabic text, translations and tools** —
  landing copy on `/surah` (exists) or `/read-quran-online` if a separate
  landing is chosen (canonical must not duplicate `/surah`)
  - How to use translations, audio, offline, text provenance.
  - keyword: read Quran online; Quran online free · en · nav · P0; **needs
    author + reviewer**
- [ ] **Learn Quran online for free: what Noor includes** —
  `/learn-quran-online` (or `/free-quran-learning-app`, pick one canonical)
  - What is free (everything), browser/PWA, privacy, source-available code,
    honest limits. No superiority claims.
  - keyword: learn Quran online; free Quran learning app · en · commercial ·
    P0; **needs author + reviewer**

### Month 2

- [ ] **How to learn to read the Quran as an adult** —
  `/learn-quran-as-an-adult`
  - Adult barriers (time, embarrassment), daily plan, teacher vs self-study.
  - keyword: learn Quran as an adult · en · info · P1; **needs author +
    reviewer**
- [ ] **Quran with English translation: how to read along** —
  `/quran-with-english-translation`
  - Translation vs Arabic, translator attribution, reading tips.
  - keyword: Quran with English translation · en · info · P0; **needs author
    + reviewer**
- [ ] **Learn Tajweed: a beginner's guided path** — `/learn-tajweed`
  - Makharij, sifaat, noon/meem rules, madd, waqf, audio examples, what the AI
    can and cannot detect.
  - keyword: learn Tajweed online free · en · info · P0; **needs author +
    qualified Tajweed reviewer**

### Month 3

- [ ] **Translation vs tafseer: what is the difference?** —
  `/translation-vs-tafsir`
  - Definitions, examples, attribution, limits of translations; don't flatten
    scholarly differences.
  - keyword: Quran translation vs tafsir · en · info · P0; **needs author +
    scholar reviewer**
- [ ] **Quran word by word: how to study each word** — `/quran-word-by-word`
  - Only once word data is licensed and the feature exists.
  - keyword: Quran word by word · en · tool/info · P0; **needs author +
    reviewer**
- [ ] **How to memorise the Quran: beginner methods and revision** —
  `/how-to-memorize-quran`
  - Planning, repetition, spaced revision, teacher feedback, link to memorise
    mode. No "one best method".
  - keyword: how to memorize Quran · en · info · P0; **needs author +
    reviewer (hifz teacher)**


## Months 4–5: Quranic Arabic and recitation (English)

### Month 4

- [ ] **Quranic Arabic for beginners: a practical roadmap** —
  `/quranic-arabic`
  - Quranic Arabic vs Modern Standard Arabic, vocabulary, roots, grammar,
    study order.
  - keyword: Quranic Arabic for beginners · en · info · P0; **needs author +
    Arabic linguist reviewer**
- [ ] **How to find the root of an Arabic word in the Quran** —
  `/quran-root-words`
  - Root concept, weak/irregular roots, ambiguity, dataset caveats.
  - keyword: Quran root words · en · tutorial · P1; **needs author +
    reviewer**
- [ ] **Quranic vocabulary: common words for new learners** —
  `/quran-vocabulary`
  - Frequency method (cited corpus), thematic groups, example ayahs.
  - keyword: Quran vocabulary · en · info · P0; **needs author + reviewer**

### Month 5

- [ ] **Quran recitation checker: what AI can and cannot detect** —
  `/ai-quran-recitation-checker`
  - Only after the benchmark exists. Supported modes, error categories,
    measured accuracy, privacy (on-device), failure cases.
  - keyword: AI Quran recitation checker · en · commercial · P0; **needs
    author + Tajweed reviewer**
- [ ] **How to improve Quran pronunciation and makharij** —
  `/quran-pronunciation-practice`
  - Articulation points, similar sounds, audio examples, when to ask a
    teacher. Don't call automated estimates "certified tajweed assessment".
  - keyword: Quran pronunciation practice · en · info · P1; **needs author +
    Tajweed reviewer**
- [ ] **How to revise memorisation without forgetting old surahs** —
  `/quran-revision`
  - Sabaq / sabqi / manzil, spaced practice, flexible schedules, regional
    differences.
  - keyword: Quran revision tool; hifz revision schedule · en · info · P1;
    **needs author + reviewer**


## Month 6: Bangla cluster (wave 1)

- [ ] **Quran tafseer in Bangla: read with source context** — `/bn/tafsir`
  - Available Bangla tafseer editions (e.g. Abu Bakar Zakaria, already in
    the app), author, translator, licence, update log. Make clear other
    languages may fall back or lack tafseer.
  - keyword: কুরআন বাংলা তাফসির · bn · info · P0; **needs Bangla author +
    scholar reviewer**
- [ ] **কুরআন শেখা: একদম নতুনদের জন্য ধাপে ধাপে গাইড** —
  `/bn/learn-quran-for-beginners`
  - হরফ, হরকত, যুক্তাক্ষর, মাখরাজ, তাজবিদ, প্রতিদিনের অনুশীলন. Native, not
    translated from English.
  - keyword: কুরআন শেখা · bn · info · P0; **needs Bangla author + reviewer**
- [ ] **অনলাইনে কুরআন শিক্ষা: ফ্রি রিডার ও অনুশীলন** —
  `/bn/learn-quran-online`
  - Free features, install, privacy, teacher caveats, local examples.
  - keyword: অনলাইনে কুরআন শিক্ষা · bn · commercial · P1; **needs Bangla
    author + reviewer**


## Month 7: Arabic (wave 2)

- [ ] **تعلم القرآن للمبتدئين: خطة واضحة للبدء** —
  `/ar/learn-quran-for-beginners`
  - أساسيات القراءة، الحركات، التجويد، التدرّب اليومي، دور المعلم. MSA register.
  - keyword: تعليم القرآن للمبتدئين · ar · info · P1; **needs Arabic author
    + scholar reviewer**
- [ ] **كيف يساعدك الذكاء الاصطناعي في تحسين تلاوة القرآن؟** —
  `/ar/ai-quran-recitation-checker`
  - الوظائف المدعومة، الدقة المقاسة، الخصوصية، حدود النظام. Never imply
    ijazah or fatwa.
  - keyword: كاشف أخطاء تلاوة القرآن بالذكاء الاصطناعي · ar · product · P1;
    **needs Arabic author + Tajweed reviewer**
- [ ] **حفظ القرآن الكريم: طرق المراجعة وتنظيم الوقت** —
  `/ar/how-to-memorize-quran`
  - keyword: حفظ القرآن الكريم · ar · info · P2; **needs Arabic author +
    hifz teacher reviewer**


## Month 8: Indonesian (wave 2)

- [ ] **Belajar Membaca Al-Qur'an dari Nol: Panduan Pemula** —
  `/id/learn-to-read-quran`
  - Huruf hijaiyah, harakat, makhraj, tajwid, latihan harian.
  - keyword: belajar membaca Al-Qur'an · id · info · P1; **needs Indonesian
    author + reviewer**
- [ ] **Cara Belajar Tajwid Bertahap dengan Contoh** — `/id/learn-tajweed`
  - Audio rights and tajwid verification required.
  - keyword: cara belajar tajwid · id · lesson · P1; **needs author + Tajweed
    reviewer**
- [ ] **Aplikasi Belajar Al-Qur'an Gratis: Panduan Fitur** —
  `/id/free-quran-learning-app`
  - Free status, Android/PWA, privacy. No inaccurate competitor comparisons.
  - keyword: aplikasi belajar Al-Qur'an gratis · id · product · P1; **needs
    author + reviewer**


## Month 9: Urdu (wave 2)

- [ ] **قرآن سیکھیں: مبتدی کے لیے مرحلہ وار رہنمائی** —
  `/ur/learn-quran-for-beginners`
  - حروف، حرکات، تلفظ، تجوید، روزانہ مشق. Native Urdu script conventions.
  - keyword: قرآن سیکھیں · ur · info · P2; **needs Urdu author + reviewer**
- [ ] **قرآن حفظ کرنے کا طریقہ: سبق اور دہرائی کا منصوبہ** —
  `/ur/how-to-memorize-quran`
  - Regional hifz terminology varies.
  - keyword: قرآن حفظ کرنے کا طریقہ · ur · info · P2; **needs author + hifz
    reviewer**
- [ ] **قرآن کا اردو ترجمہ اور لفظ بہ لفظ معنی** — `/ur/quran-word-by-word`
  - Rights clearance for word data.
  - keyword: قرآن کا اردو ترجمہ · ur · reader/vocab · P2; **needs author +
    reviewer**


## Month 10: Turkish (wave 3)

- [ ] **Kur'an Okumayı Sıfırdan Öğrenmek: Başlangıç Rehberi** —
  `/tr/learn-to-read-quran`
  - keyword: Kur'an okumayı öğrenmek · tr · info · P2; **needs Turkish author
    + reviewer**
- [ ] **Kur'an Kelime Kelime Anlamı: Arapça Kelime Rehberi** —
  `/tr/quran-word-by-word`
  - A word gloss is not a full interpretation; say so.
  - keyword: Kuran kelime kelime anlamı · tr · vocab · P2; **needs author +
    reviewer**
- [ ] **Kuran Ezberleme: Günlük Tekrar Planı** — `/tr/how-to-memorize-quran`
  - keyword: Kuran ezberleme · tr · info · P2; **needs author + reviewer**


## Month 11: French (wave 3)

- [ ] **Apprendre à lire le Coran : guide pour débutants** —
  `/fr/learn-to-read-quran`
  - Arabic script, pronunciation, limits of transliteration.
  - keyword: apprendre le Coran · fr · info · P2; **needs French author +
    Muslim educator reviewer**
- [ ] **Mémoriser le Coran : méthode de révision progressive** —
  `/fr/how-to-memorize-quran`
  - keyword: mémoriser le Coran · fr · info · P2; **needs author + reviewer**
- [ ] **Coran en français : traduction, tafsir et sources** —
  `/fr/translation-vs-tafsir`
  - Translator labels, tafseer distinction, licence check.
  - keyword: Coran en français · fr · source guide · P2; **needs author +
    scholar reviewer**


## Month 12: German (wave 3) and optimisation

- [ ] **Koran lesen lernen für Anfänger: Schritt für Schritt** —
  `/de/learn-to-read-quran`
  - keyword: Koran lesen lernen · de · info · P2; **needs German author +
    reviewer**
- [ ] **Koran auf Deutsch: Übersetzung und Kontext verstehen** —
  `/de/translation-vs-tafsir`
  - Don't conflate a translator's wording with scripture.
  - keyword: Koran auf Deutsch · de · source guide · P2; **needs author +
    scholar reviewer**
- [ ] **Koran auswendig lernen: Wiederholungsplan** —
  `/de/how-to-memorize-quran`
  - keyword: Koran auswendig lernen · de · info · P2; **needs author +
    reviewer**
- [ ] **Optimise with Search Console data**: improve high-impression / low-CTR
  pages, merge pages with no traffic, add FAQ sections for observed questions.
  Owner: growth + editorial.

Malay (`ms`) pages wait until the locale exists (`add-ui-language` skill).


## Parallel tracks (data features that unlock pages)

From the Gemini phasing. Each is a separate feature with its own OpenSpec
change (`feature-design` / `add-data-feature` skills).

- [ ] Licensed word-by-word and morphology data → unlocks `/quran-word-by-word`,
  `/quran-vocabulary`, `/quran-root-words`, grammar guides.
- [ ] Quran search tool (static index shards per language) → `/quran-search`.
- [ ] More verified tafseer languages → more indexable ayah pages per locale.
- [ ] Topic study hubs (patience, mercy, family…) → 50+ hubs, **each
  human-curated and reviewed**, with the verse selection method shown.
- [ ] Original research (only with clean data and review): open Quranic word
  frequency dataset; yearly Quran web accessibility benchmark.
- [ ] Decision on `/ask-quran` (retrieval-only over verified sources, or not
  at all). Blocked by INVARIANT 2 until the maintainer decides.


## The 18 question categories → where answers live

Rule: don't create one URL per question variant. Route each question to a
pillar page, a FAQ block on a pillar, or the `/faq` page. Create
`/questions/[slug]` only for a distinct intent with enough verified content.

| # | Category | Example question | Answer format | Noor destination |
| --- | --- | --- | --- | --- |
| 1 | Beginners | How can I learn Quran as a beginner? | Pillar guide | `/learn-quran-for-beginners` |
| 2 | Reading | How do I read with correct pauses (waqf)? | Guide + FAQ | `/learn-to-read-quran` |
| 3 | Understanding | How to understand Quran without knowing Arabic? | Pillar guide | `/understand-quran` |
| 4 | Quranic Arabic | How is Quranic Arabic different from Modern Standard Arabic? | Comparison guide | `/quranic-arabic` (section) |
| 5 | Grammar | What are verb forms (awzan) in the Quran? | Grammar guide + examples | `/quran-grammar/verb-forms` |
| 6 | Vocabulary | What are the most common words in the Quran? | Frequency table + tool | `/quran-vocabulary` |
| 7 | Memorisation | How can I memorise and keep it? | Method guide + memorise mode | `/how-to-memorize-quran` |
| 8 | Tajweed | What are the rules of noon sakinah and tanween? | Illustrated rule guide with audio | `/learn-tajweed/noon-sakinah-tanween` |
| 9 | Translation | Which translation is easiest for beginners? | Comparison (facts about translators, no ranking of faith) | `/compare-quran-translations` |
| 10 | Tafseer | Where can I read authentic tafseer online free? | Tafseer hub with attribution | `/tafsir`, `/bn/tafsir` |
| 11 | Children | At what age should a child start? | Parent guide | `/learn-quran-for-kids` (P2) |
| 12 | Adults | Can adults learn to read from scratch? | Adult curriculum guide | `/learn-quran-as-an-adult` |
| 13 | Without a teacher | How to learn Quran without a teacher? | Self-study guide + practice tool | `/learn-quran-without-teacher` |
| 14 | Learning with AI | Is AI recitation checking accurate and appropriate? | Method + limits page | `/how-ai-recitation-feedback-works` |
| 15 | Study tools | Free alternative for hiding verses while memorising? | Feature page + tool | `/quran-memorization-tools` |
| 16 | Quran search | Which surah mentions patience (sabr)? | Search tool | `/quran-search` |
| 17 | Verses and meanings | Meaning and context of Surah Al-Muzzammil? | Surah / ayah page with verified tafseer | `/surah/al-muzzammil` (exists) |
| 18 | Religious etiquette | Etiquette (adab) of reciting from a screen? | FAQ citing named scholars, never an AI ruling | `/faq` (reviewed answer only) |


## User question hypotheses

**These are curated hypotheses, not observed queries.** None has measured
demand. Replace and extend them with Search Console queries, autocomplete,
People Also Ask, AlsoAsked, Reddit/Quora (record URL and date) and support
messages. Every answer needs an author and a reviewer.

To grow toward a verified 1,000-question set: collect 20–30 seed queries per
market in a manual browser session (record country, language, device, date,
exact wording), deduplicate by language-specific meaning (keep script and
spelling variants that change intent), and assign each question to an
existing page before creating a new one.

### Beginners → `/learn-quran-for-beginners`

- How can I learn the Quran as a complete beginner?
- Where should I start learning the Quran?
- Can I learn to read the Quran by myself?
- How long does it take to learn to read the Quran? (answer without a promise)
- Can adults learn the Quran from zero?
- How can a non-Arabic speaker learn the Quran?
- Should I learn Arabic letters before reading the Quran?
- What should I learn first: Noorani Qaida, Tajweed, or Quran reading?
- How many minutes a day should a beginner study the Quran?
- Can I learn the Quran online for free?
- How do I choose a reliable Quran learning resource?
- How can a new Muslim start reading the Quran? (→ `/quran-for-new-muslims`)
- How can I learn the Quran if I have no teacher? (→ `/learn-quran-without-teacher`)
- How can I learn Quran with a busy work schedule? (→ `/daily-quran-study-plan`)

### Reading and script → `/learn-to-read-quran` or `/surah`

- How do I recognise Arabic letters in Quranic script?
- How do I read Arabic with harakat?
- How can I read the Quran without knowing Arabic?
- What is the difference between Uthmani and IndoPak script?
- How do I improve my Quran reading fluency?
- How do I read the Quran with correct pauses?
- What do the small symbols in the Quran mean?
- How can I practise reading one ayah at a time?
- Can I listen to a recitation while following the text?
- How can I read the Quran with translation side by side?
- How do I find a verse when I only remember a few words? (→ `/quran-search`)
- How can I compare different Quran translations?

### Understanding and tafseer → `/understand-quran`, `/tafsir`, `/translation-vs-tafsir`

- How can I understand the Quran instead of only reading it?
- What is the best way to study the Quran with meaning?
- How should a beginner use tafseer?
- What is the difference between Quran translation and tafseer?
- Can a translation fully explain the meaning of the Quran?
- Which sources should I use to understand a verse?
- How do I study the context of an ayah?
- How can I compare tafseer explanations responsibly?
- How do I tell a translation from a personal explanation?
- Can AI explain Quran verses accurately? (answer: Noor does not generate explanations; why)
- How should I verify an AI answer about the Quran?
- Where can I read Quran tafseer in Bangla? (→ `/bn/tafsir`)
- How can I study one surah deeply?
- How do I know whether a Quran translation is reliable? (→ `/sources`)

### Quranic Arabic, grammar, vocabulary → `/quranic-arabic`, `/quran-vocabulary`, `/quran-grammar`

- How do I start learning Quranic Arabic?
- What is the difference between Quranic Arabic and Modern Standard Arabic?
- Can I learn Quranic Arabic without learning spoken Arabic?
- How can I learn Quranic Arabic vocabulary?
- What are the most common words in the Quran?
- How do I find the root of an Arabic word in the Quran?
- How do Arabic roots help me understand Quranic words?
- What is sarf in Quranic Arabic?
- What is nahw in Quranic Arabic?
- How do I identify nouns, verbs and particles in an ayah?
- What are the common verb patterns in Quranic Arabic?
- Can I search Quranic words without harakat?
- How do I understand a word with different meanings in context?
- How do I use a Quranic Arabic dictionary?

### Memorisation → `/how-to-memorize-quran`, `/quran-revision`, `/quran-memorization-tools`

- How can I memorise the Quran effectively?
- What is a good memorisation method for beginners?
- How many ayahs should I memorise each day?
- How can I revise what I have already memorised?
- How do I build a hifz revision schedule?
- What are sabaq, sabqi and manzil in hifz?
- How can I stop forgetting memorised verses?
- How can I memorise the Quran while working or studying?
- How do I test my memorisation without looking?
- How can I hide verses while memorising?
- What is verse peeking and how does it help?
- How can I identify the verses I keep forgetting?
- How often should I revise a memorised surah?
- How can I memorise similar verses (mutashabihat)?
- How do I revise old hifz while learning new verses?

### Tajweed and recitation → `/learn-tajweed`, `/quran-recitation-practice`

- What is Tajweed and why is it important?
- How can I learn Tajweed step by step?
- Can I practise Tajweed online for free?
- What are makharij al-huruf?
- How can I tell similar Arabic sounds apart when reciting?
- What is the difference between a recitation mistake and a Tajweed mistake?
- How can I improve my tilawah at home?
- How can I compare my recitation with a qualified reciter?
- How can I practise madd, ghunnah and qalqalah?
- How do I know where to stop while reciting?

### AI, tools and privacy → `/how-ai-recitation-feedback-works`, `/ai-quran-recitation-checker`, `/install`, `/free-quran-learning-app`

- Can an app detect mistakes in my Quran recitation?
- Can AI check my Quran pronunciation?
- Can AI detect harakat (tashkeel) mistakes?
- Can AI detect Tajweed mistakes in real time?
- How accurate is Quran recitation recognition?
- Should I rely on an AI tool to correct my recitation?
- Is there a free Quran app without a subscription?
- Does a Quran AI tool store my voice recordings? (Noor: no, on-device)
- Can I use a Quran learning app offline?
- How can I install a Quran learning website as an app?
- Does a Quran PWA work on iPhone?
- Can I use a Quran learning app on a low-end Android phone?
- How do I find Quran translations in my language? (→ `/languages`)
- Does an AI Quran assistant give fatwas? (answer: no; Noor does not)
- What sources should an AI Quran tool cite? (→ `/sources`)

### Children, parents and teachers → `/learn-quran-for-kids`, `/for-quran-teachers` (P2)

- How can I teach a child to read the Quran?
- What age should a child start learning the Quran?
- How long should children practise each day?
- How can parents help children memorise short surahs?
- What is a good family Quran routine?
- How can a teacher track students' recitation progress?
- Can students practise recitation without a live teacher?
- How can adults who are embarrassed about mistakes start learning?

### Bangla → `/bn/...`

- কুরআন শেখা কীভাবে শুরু করব? (How do I start learning Quran?) → `/bn/learn-quran-for-beginners`
- বড় বয়সে কি কুরআন পড়া শেখা যায়? (Can I learn as an adult?) → FAQ on `/bn/learn-quran-for-beginners`
- বাংলা অর্থসহ কুরআন কীভাবে পড়ব? (How to read with Bangla meaning?) → `/bn/surah`
- কুরআনের তাজবিদ কীভাবে শিখব? (How to learn tajweed?) → `/bn/learn-tajweed`
- কুরআন মুখস্থ করে ভুলে গেলে কী করব? (What if I forget what I memorised?) → `/bn/quran-revision`
- কুরআন পড়ার ভুল কি AI দিয়ে শনাক্ত করা যায়? (Can AI detect reading mistakes?) → `/bn/ai-quran-recitation-checker`
- কুরআনের আরবি শব্দের মূল কীভাবে বের করব? (How to find a word's root?) → `/bn/quran-root-words`
- শিক্ষক ছাড়া কি কুরআন শেখা সম্ভব? (Possible without a teacher?) → FAQ

### Arabic → `/ar/...`

- كيف أتعلم قراءة القرآن من الصفر؟ → `/ar/learn-quran-for-beginners`
- ما أفضل طريقة لحفظ القرآن الكريم؟ → `/ar/how-to-memorize-quran`
- كيف أفهم معاني القرآن؟ → `/ar/understand-quran`
- هل يمكن للذكاء الاصطناعي تصحيح تلاوة القرآن؟ → `/ar/ai-quran-recitation-checker`
- كيف أتعلم التجويد خطوة بخطوة؟ → `/ar/learn-tajweed`
- ما الفرق بين التفسير والترجمة؟ → `/ar/translation-vs-tafsir`
- كيف أتعلم مفردات القرآن؟ → `/ar/quran-vocabulary`
- هل أستطيع تعلم القرآن بدون معلم؟ → FAQ

### Urdu → `/ur/...`

- قرآن کیسے پڑھنا سیکھیں؟ → `/ur/learn-quran-for-beginners`
- گھر پر تجوید کیسے سیکھیں؟ → `/ur/learn-tajweed`
- قرآن حفظ کرنے کا بہترین طریقہ کیا ہے؟ → `/ur/how-to-memorize-quran`
- قرآن کا اردو ترجمہ کیسے پڑھیں؟ → `/ur/surah`
- کیا مصنوعی ذہانت تلاوت کی غلطی پکڑ سکتی ہے؟ → `/ur/ai-quran-recitation-checker`
- قرآنی الفاظ کے معنی کیسے سیکھیں؟ → `/ur/quran-vocabulary`

### Indonesian → `/id/...`

- Bagaimana cara belajar membaca Al-Qur'an dari awal? → `/id/learn-to-read-quran`
- Bagaimana cara menghafal Al-Qur'an dengan konsisten? → `/id/how-to-memorize-quran`
- Bagaimana cara belajar tajwid secara bertahap? → `/id/learn-tajweed`
- Apakah AI bisa membantu memperbaiki bacaan Al-Qur'an? → `/id/ai-quran-recitation-checker`
- Bagaimana memahami arti kata dalam Al-Qur'an? → `/id/quran-vocabulary`
- Apa perbedaan terjemahan dan tafsir Al-Qur'an? → `/id/translation-vs-tafsir`

### French, German, Turkish

- Comment apprendre à lire le Coran en tant que débutant ? → `/fr/learn-to-read-quran`
- Comment mémoriser le Coran efficacement ? → `/fr/how-to-memorize-quran`
- Peut-on apprendre le tajwid gratuitement en ligne ? → `/fr/learn-tajweed`
- L'IA peut-elle corriger la récitation du Coran ? → `/fr/ai-quran-recitation-checker`
- Wie kann ich als Anfänger den Koran lesen lernen? → `/de/learn-to-read-quran`
- Wie kann ich den Koran effektiv auswendig lernen? → `/de/how-to-memorize-quran`
- Kann KI Fehler beim Koranrezitieren erkennen? → `/de/ai-quran-recitation-checker`
- Kur'an okumayı sıfırdan nasıl öğrenebilirim? → `/tr/learn-to-read-quran`
- Kur'an ezberlemek için en iyi yöntem nedir? → `/tr/how-to-memorize-quran`
- Yapay zeka Kur'an tilavetindeki hataları tespit edebilir mi? → `/tr/ai-quran-recitation-checker`
