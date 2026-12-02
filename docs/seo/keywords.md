# Keyword targets

Part of `docs/seo/`. See `strategy.md` §3 for clusters and §5 for the URL
scheme.

**Evidence boundary.** Every keyword here is a **research candidate**, not
observed demand. Search volume, keyword difficulty and CPC were **not
measured** (column "Vol." = `n/m`). Fill them from Google Ads Keyword Planner
(per country *and* language), and write the source and date next to each
number.

**Score** is the ChatGPT package's 0–100 prioritisation heuristic:
`(25·Relevance + 20·Intent fit + 15·Demand guess + 25·SERP opportunity +
15·Feasibility) / 5`, each input rated 1–5. It is **not** a ranking
probability, a volume or a difficulty. Re-score after real data arrives, and
never let a high score override religious accuracy, licensing or feature
readiness.

**Priority:** P0 build first · P1 next · P2 needs validation · P3 defer.

**URLs** follow Noor's scheme: English unprefixed, other locales `/{code}/…`,
no trailing slash. "exists" means the route is live today; everything else is
planned. Many research URLs were near-duplicates, so they are **consolidated**
into one target page per intent to avoid cannibalisation.


## 1. English targets by cluster

Market: global, with US, UK, Canada and Australia as the English benchmark.

### Core learning and beginners

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| learn Quran for beginners | Info | 92 | P0 | n/m | `/learn-quran-for-beginners` |
| how to learn Quran | Info | 92 | P0 | n/m | `/learn-quran-for-beginners` |
| Quran study for beginners | Info | 86 | P0 | n/m | `/learn-quran-for-beginners` |
| Quran study plan for beginners | Info | 86 | P0 | n/m | `/daily-quran-study-plan` |
| learn Quran in 10 minutes a day | Info | 82 | P0 | n/m | `/daily-quran-study-plan` |
| daily Quran reading plan | Info | 77 | P1 | n/m | `/daily-quran-study-plan` |
| learn Quran online | Commercial | 84 | P0 | n/m | `/learn-quran-online` |
| learn quran free online | Info | 82 | P0 | n/m | `/learn-quran-online` |
| quran lessons online free | Info | 82 | P0 | n/m | `/learn-quran-online` |
| Quran learning resources free | Commercial | 77 | P1 | n/m | `/learn-quran-online` |
| learn Quran | Info | 79 | P1 | n/m | `/learn-quran` (hub; head term, crowded SERP) |
| learn to read Quran | Info | 84 | P0 | n/m | `/learn-to-read-quran` |
| quran reading practice for beginners | Info | 82 | P0 | n/m | `/learn-to-read-quran` |
| Noorani Qaida lessons online | Info | 82 | P0 | n/m | `/noorani-qaida` |
| learn Quran as an adult | Info | 84 | P0 | n/m | `/learn-quran-as-an-adult` |
| learn Quran without teacher | Info | 81 | P0 | n/m | `/learn-quran-without-teacher` |
| Quran for new Muslims | Info | 82 | P0 | n/m | `/quran-for-new-muslims` |
| Quran for kids learning | Info | 72 | P1 | n/m | `/learn-quran-for-kids` (after safeguarding design) |

### Reading and translation

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| read Quran online | Nav | 79 | P1 | n/m | `/surah` (exists) |
| Quran online free | Nav | 79 | P1 | n/m | `/surah` (exists) |
| Quran Arabic text | Nav | 75 | P1 | n/m | `/surah` (exists) |
| read Quran with English translation | Info | 84 | P0 | n/m | `/quran-with-english-translation` (guide linking to `/surah`) |
| Quran with translation | Info | 79 | P1 | n/m | `/quran-with-english-translation` |
| Quran in English | Info | 75 | P1 | n/m | `/quran-with-english-translation` |
| Quran in multiple languages | Info | 77 | P1 | n/m | `/languages` (coverage matrix) |
| Quran translation comparison | Info | 74 | P1 | n/m | `/compare-quran-translations` (only with rights + real analysis) |
| Quran with Bangla translation | Info | 92 | P0 | n/m | `/bn/surah` (exists) |
| Quran Bangla meaning | Info | 92 | P0 | n/m | `/bn/surah` (exists) |

### Understanding and tafseer

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| Quran tafsir in Bangla | Info | 92 | P0 | n/m | `/bn/tafsir` |
| understand Quran in English | Info | 86 | P0 | n/m | `/understand-quran` |
| how to understand Quran | Info | 86 | P0 | n/m | `/understand-quran` |
| Quran explained for beginners | Info | 86 | P0 | n/m | `/understand-quran` |
| learn quran with translation | Info | 82 | P0 | n/m | `/understand-quran` |
| Quran comprehension for beginners | Info | 82 | P0 | n/m | `/understand-quran` |
| quran meaning in simple English | Info | 82 | P0 | n/m | `/understand-quran` |
| Quran meaning and explanation | Info | 75 | P1 | n/m | `/understand-quran` |
| Quran translation vs tafsir | Info | — | P0 | n/m | `/translation-vs-tafsir` |
| Quran surah with tafsir and translation | Info | 82 | P0 | n/m | `/tafsir` → ayah pages with tafseer |
| Quran tafsir in English | Info | 72 | P1 | n/m | `/tafsir` (only once a verified English tafseer is licensed) |

### Quranic Arabic and vocabulary

Pages need a licensed morphology / word dataset first (e.g. Quranic Arabic
Corpus terms).

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| Quran vocabulary | Info | 89 | P0 | n/m | `/quran-vocabulary` |
| Quranic words meaning | Info | 89 | P0 | n/m | `/quran-vocabulary` |
| Quranic Arabic words list | Info | 82 | P0 | n/m | `/quran-vocabulary` |
| Quran dictionary | Info | 84 | P0 | n/m | `/quran-vocabulary` |
| Quran word by word | Info | 84 | P0 | n/m | `/quran-word-by-word` |
| Quran word by word translation | Info | 84 | P0 | n/m | `/quran-word-by-word` |
| Quran translation word meaning | Info | 82 | P0 | n/m | `/quran-word-by-word` |
| Quran root words | Info | 86 | P0 | n/m | `/quran-root-words` |
| Arabic roots in the Quran | Info | 82 | P0 | n/m | `/quran-root-words` |
| learn Quranic Arabic | Info | 89 | P0 | n/m | `/quranic-arabic` |
| Quranic Arabic for beginners | Info | 89 | P0 | n/m | `/quranic-arabic` |
| Quranic Arabic | Info | 84 | P0 | n/m | `/quranic-arabic` |
| Quranic Arabic grammar | Info | 86 | P0 | n/m | `/quran-grammar` |
| Quran grammar | Info | 81 | P0 | n/m | `/quran-grammar` |
| Quran verb forms explained | Info | 82 | P0 | n/m | `/quran-grammar/verb-forms` |
| Quran nahw for beginners | Info | 82 | P0 | n/m | `/quran-grammar` |
| Quran sarf lessons | Info | 82 | P0 | n/m | `/quran-morphology` |
| Quran morphology | Info | 74 | P1 | n/m | `/quran-morphology` |

### Search tools

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| search Quran by word | Info | 92 | P0 | n/m | `/quran-search` (tool page indexed, `?q=` results `noindex`) |
| Quran word search | Nav | 84 | P0 | n/m | `/quran-search` |
| search Quran by topic | Info | 86 | P0 | n/m | `/quran-search` |
| Quran verse finder | Info | 77 | P1 | n/m | `/quran-search` |

### Recitation, tajweed and AI feedback

Publish the AI pages only after the recitation benchmark exists (supported
error types, false-positive / false-negative rates, known failures, teacher
review).

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| AI Quran recitation checker | Commercial | 94 | P0 | n/m | `/ai-quran-recitation-checker` |
| free AI Quran recitation feedback | Commercial | 91 | P0 | n/m | `/ai-quran-recitation-checker` |
| Quran recitation mistake detection | Info / commercial | 86 | P0 | n/m | `/ai-quran-recitation-checker` |
| check Quran recitation online | Commercial | 86 | P0 | n/m | `/ai-quran-recitation-checker` |
| Quran recitation assessment online | Info | 82 | P0 | n/m | `/ai-quran-recitation-checker` |
| AI Tajweed feedback | Info | 82 | P0 | n/m | `/ai-quran-recitation-checker` (careful: say what tajweed rules are and are *not* checked) |
| Quran tilawat correction online | Info | 82 | P0 | n/m | `/ai-quran-recitation-checker` (South Asian phrasing) |
| Quran AI / Quran AI free | Info / commercial | 89 / 94 | P0 | n/m | `/quran-ai` (what Noor's on-device AI does and doesn't do) |
| AI Quran assistant | Commercial | 89 | **blocked** | n/m | Needs maintainer decision (INVARIANT 2) |
| ask questions about the Quran | Info | 86 | **blocked** | n/m | `/ask-quran` only if retrieval-only over verified sources is approved |
| what does this Quran verse mean | Info | 82 | **blocked** | n/m | Route to ayah pages with tafseer instead |
| Quran questions answered with sources | Info | 82 | **blocked** | n/m | Same |
| Quran pronunciation practice | Info | 86 | P0 | n/m | `/quran-pronunciation-practice` |
| Quran phoneme pronunciation | Info | 74 | P1 | n/m | `/quran-pronunciation-practice` |
| tajweed makharij practice | Info | 82 | P0 | n/m | `/learn-tajweed/makharij` |
| Quran Tajweed rules for beginners | Info | 87 | P0 | n/m | `/learn-tajweed` |
| learn Tajweed online free | Info | 84 | P0 | n/m | `/learn-tajweed` |
| Tajweed practice online | Info | 84 | P0 | n/m | `/quran-recitation-practice` |
| Quran recitation practice | Info | 84 | P0 | n/m | `/quran-recitation-practice` |

### Memorisation

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| hide Quran verses for memorization | Info | 91 | P0 | n/m | `/quran-memorization-tools` (explains memorise mode) |
| Quran verse peeking tool | Info | 91 | P0 | n/m | `/quran-memorization-tools` |
| free Quran memorization app | Commercial | 89 | P0 | n/m | `/quran-memorization-tools` |
| Quran memorization app | Commercial | 84 | P0 | n/m | `/quran-memorization-tools` |
| Quran revision tool | Info | 89 | P0 | n/m | `/quran-revision` |
| hifz revision schedule | Info | 82 | P0 | n/m | `/quran-revision` |
| sabaq sabqi manzil tracker | Info | 82 | P0 | n/m | `/quran-revision` (South Asian hifz terms) |
| Quran memorization techniques | Info | 86 | P0 | n/m | `/how-to-memorize-quran` |
| how to memorize Quran | Info | 84 | P0 | n/m | `/how-to-memorize-quran` |
| Hifz Quran online | Commercial | 86 | P0 | n/m | `/how-to-memorize-quran` |
| memorize Quran | Info | 79 | P1 | n/m | `/how-to-memorize-quran` |

### App discovery

| Keyword | Intent | Score | Pri | Vol. | Noor URL |
| --- | --- | --- | --- | --- | --- |
| free Quran learning app | Commercial | 92 | P0 | n/m | `/free-quran-learning-app` |
| Quran learning app | Commercial | 84 | P0 | n/m | `/free-quran-learning-app` |
| Quran study app | Commercial | 72 | P1 | n/m | `/free-quran-learning-app` |
| Quran study tools | Info | 81 | P0 | n/m | `/free-quran-learning-app` (tools section) |
| Quran and Arabic learning tools | Info | 74 | P1 | n/m | `/free-quran-learning-app` |
| Quran learning website | Commercial | 72 | P1 | n/m | `/` (home) |
| offline Quran learning app | Commercial | 74 | P1 | n/m | `/install` |
| Quran learning PWA | Nav | 65 | P2 | n/m | `/install` |


## 2. Native-language keywords

Rules for every row:

- Written natively by a fluent editor, never machine-translated from English.
- Check spelling, diacritics and regional phrasing in the live local SERP
  before publishing.
- Religious terms reviewed by a native Islamic-studies reviewer.
- **Noor URL** uses the shared English slug (see `strategy.md` §5). The
  research suggested a native slug; it is kept in the last column in case the
  maintainer chooses native slugs later.

### Bangla (`bn`): wave 1

Variants to test: কুরআন / কোরআন / কুরান; Banglish ("quran shikkha",
"quran bangla"). Keep তিলাওয়াত (recitation), তাজবিদ (tajweed), হিফজ / মুখস্থ
(memorisation), অনুবাদ (translation) and তাফসির (tafseer) as separate intents.

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| কুরআন শব্দে শব্দে অর্থ | Quran word-by-word meaning | 89 | P0 | n/m | `/bn/quran-word-by-word` | same |
| কুরআনের শব্দের অর্থ | meaning of Quran words | 89 | P0 | n/m | `/bn/quran-vocabulary` | same |
| কুরআন শেখা | learning Quran | 87 | P0 | n/m | `/bn/learn-quran-for-beginners` | `/bn/quran-shikha` |
| অনলাইনে কুরআন শিক্ষা | online Quran learning | 87 | P0 | n/m | `/bn/learn-quran-online` | `/bn/online-quran-learning` |
| কুরআন তাজবিদ শেখা | learn Quran tajweed | 87 | P0 | n/m | `/bn/learn-tajweed` | `/bn/tajweed` |
| কুরআন পড়ার ভুল ধরার অ্যাপ | app that finds Quran reading mistakes | 84 | P0 | n/m | `/bn/ai-quran-recitation-checker` | `/bn/recitation-feedback` |
| কুরআন মুখস্থ করার নিয়ম | how to memorise the Quran | 83 | P0 | n/m | `/bn/how-to-memorize-quran` | `/bn/quran-memorization` |
| কুরআন বাংলা অনুবাদ | Quran Bangla translation | 82 | P0 | n/m | `/bn/surah` (exists) | `/bn/quran-bangla-translation` |
| কুরআন বাংলা তাফসির | Quran Bangla tafseer | — | P0 | n/m | `/bn/tafsir` | same |
| কুরআন কীভাবে শিখব | how do I learn Quran | 75 | P1 | n/m | `/bn/learn-quran-for-beginners` (FAQ block) | `/bn/questions/how-to-learn-quran` |
| কুরআন শেখার উপায় | ways to learn Quran | — | P1 | n/m | `/bn/learn-quran-for-beginners` | — |
| কুরআন তিলাওয়াত শুদ্ধ করার উপায় | how to correct recitation | — | P1 | n/m | `/bn/quran-recitation-practice` | — |

### Arabic (`ar`): wave 2

Distinguish MSA, everyday phrasing, classical terms and Latin transliteration
(see `strategy.md` §4). Use MSA register in pages, not dialect.

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| تعليم القرآن للمبتدئين | teaching Quran to beginners | 83 | P0 | n/m | `/ar/learn-quran-for-beginners` | `/ar/taallum-al-quran-lilmubtadiin` |
| معاني كلمات القرآن | meanings of Quran words | 83 | P0 | n/m | `/ar/quran-vocabulary` | same |
| القرآن كلمة بكلمة | Quran word by word | 83 | P0 | n/m | `/ar/quran-word-by-word` | `/ar/word-by-word` |
| تعلم القرآن | learn Quran | 81 | P0 | n/m | `/ar/learn-quran` | `/ar/taallum-al-quran` |
| تعلم تجويد القرآن | learn Quran tajweed | 81 | P0 | n/m | `/ar/learn-tajweed` | same |
| كاشف أخطاء تلاوة القرآن بالذكاء الاصطناعي | AI Quran recitation error detector | 78 | P1 | n/m | `/ar/ai-quran-recitation-checker` | `/ar/ai-recitation-checker` |
| حفظ القرآن الكريم | memorising the Holy Quran | 77 | P1 | n/m | `/ar/how-to-memorize-quran` | `/ar/hifz-al-quran` |
| قراءة القرآن مع التفسير | reading Quran with tafseer | 69 | P2 | n/m | `/ar/tafsir` (only with a verified Arabic tafseer) | `/ar/quran-with-tafsir` |
| تعلم العربية القرآنية | learn Quranic Arabic | 69 | P2 | n/m | `/ar/quranic-arabic` | same |
| كيف أتعلم قراءة القرآن من الصفر؟ | how do I learn to read Quran from zero? | 69 | P2 | n/m | `/ar/learn-quran-for-beginners` (FAQ) | `/ar/questions/learn-quran-from-zero` |
| إعراب القرآن / مفردات القرآن | Quran grammar analysis / vocabulary | — | P2 | n/m | `/ar/quran-grammar`, `/ar/quran-vocabulary` | — |
| تحفيظ القرآن بالذكاء الاصطناعي | Quran memorisation with AI | — | P2 | n/m | `/ar/quran-memorization-tools` | — |

### Urdu (`ur`): wave 2

Test Urdu script and Roman Urdu ("quran seekhna", "tajweed seekhein",
"quran urdu tarjuma", "hifz e quran") separately. Never mix scripts on one URL.

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| قرآن لفظ بہ لفظ ترجمہ | Quran word-by-word translation | 83 | P0 | n/m | `/ur/quran-word-by-word` | `/ur/word-by-word` |
| قرآن کے الفاظ کے معنی | meanings of Quran words | 83 | P0 | n/m | `/ur/quran-vocabulary` | same |
| قرآن سیکھیں | learn Quran | 81 | P0 | n/m | `/ur/learn-quran-for-beginners` | `/ur/quran-seekhein` |
| آن لائن قرآن سیکھیں | learn Quran online | 81 | P0 | n/m | `/ur/learn-quran-online` | `/ur/online-quran-learning` |
| تجوید قرآن سیکھیں | learn Quran tajweed | 81 | P0 | n/m | `/ur/learn-tajweed` | `/ur/tajweed` |
| قرآن حفظ کرنے کا طریقہ | method to memorise Quran | 77 | P1 | n/m | `/ur/how-to-memorize-quran` | `/ur/hifz-guide` |
| قرآن کا اردو ترجمہ | Quran Urdu translation | 76 | P1 | n/m | `/ur/surah` (exists) | `/ur/quran-translation` |

### Indonesian (`id`): wave 2

Variants: Al-Qur'an / Alquran / Al Quran / Quran. Terms: *mengaji*, *tajwid*,
*hafalan*, *tahfiz*, *tafsir*. Don't reuse Malay pages.

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| belajar membaca Al-Qur'an dari nol | learn to read Quran from zero | 83 | P0 | n/m | `/id/learn-to-read-quran` | `/id/belajar-membaca-quran` |
| arti kata dalam Al-Qur'an | meaning of words in Quran | 83 | P0 | n/m | `/id/quran-vocabulary` | `/id/kosakata-quran` |
| belajar Al-Qur'an | learn Quran | 81 | P0 | n/m | `/id/learn-quran` | `/id/belajar-al-quran` |
| cara belajar tajwid Al-Qur'an | how to learn tajweed | 81 | P0 | n/m | `/id/learn-tajweed` | `/id/belajar-tajwid` |
| belajar Al-Qur'an dengan AI | learn Quran with AI | 79 | P1 | n/m | `/id/quran-ai` | same |
| menghafal Al-Qur'an | memorising the Quran | 77 | P1 | n/m | `/id/how-to-memorize-quran` | `/id/menghafal-quran` |
| terjemahan Al-Qur'an bahasa Indonesia | Indonesian Quran translation | 76 | P1 | n/m | `/id/surah` (exists) | `/id/terjemahan-quran` |
| aplikasi belajar Al-Qur'an gratis | free Quran learning app | 69 | P2 | n/m | `/id/free-quran-learning-app` | `/id/aplikasi-belajar-quran` |
| baca alquran online / belajar mengaji | read Quran online / learn to recite | — | P1 | n/m | `/id/surah`, `/id/learn-to-read-quran` | — |
| tafsir al quran bahasa indonesia | Indonesian Quran tafseer | — | P2 | n/m | `/id/tafsir` (only with verified tafseer) | — |

### Turkish (`tr`): wave 3

Variants: Kur'an / Kuran / Kur'an-ı Kerim. *Meal* = translation, *tecvid* =
tajweed, *ezber* = memorisation. Diyanet-familiar terminology.

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| Kuran kelime kelime anlamı | Quran word-by-word meaning | 83 | P0 | n/m | `/tr/quran-word-by-word` | `/tr/kuran-kelime-kelime` |
| Kur'an öğren | learn Quran | 81 | P0 | n/m | `/tr/learn-quran` | `/tr/kuran-ogren` |
| tecvid öğren | learn tajweed | 81 | P0 | n/m | `/tr/learn-tajweed` | `/tr/tecvid-ogren` |
| Kur'an okumayı öğrenmek | learning to read Quran | 76 | P1 | n/m | `/tr/learn-to-read-quran` | `/tr/kuran-okumayi-ogrenmek` |
| Kur'an meali | Quran translation | 76 | P1 | n/m | `/tr/surah` (exists) | `/tr/kuran-meali` |
| Kuran ezberleme teknikleri | Quran memorisation techniques | 77 | P1 | n/m | `/tr/how-to-memorize-quran` | `/tr/kuran-ezberleme` |

### French (`fr`): wave 3

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| apprendre à lire le Coran pour débutant | learn to read Quran, beginner | 83 | P0 | n/m | `/fr/learn-to-read-quran` | `/fr/lire-le-coran-debutant` |
| vocabulaire coranique arabe | Quranic Arabic vocabulary | 83 | P0 | n/m | `/fr/quran-vocabulary` | `/fr/vocabulaire-coranique` |
| apprendre le Coran | learn Quran | 81 | P0 | n/m | `/fr/learn-quran` | `/fr/apprendre-le-coran` |
| apprendre le tajwid | learn tajweed | 81 | P0 | n/m | `/fr/learn-tajweed` | `/fr/apprendre-tajwid` |
| mémoriser le Coran méthode | Quran memorisation method | 77 | P1 | n/m | `/fr/how-to-memorize-quran` | `/fr/memoriser-coran` |
| Coran en français avec traduction | Quran in French with translation | 76 | P1 | n/m | `/fr/surah` (exists) | `/fr/coran-traduction` |

### German (`de`): wave 3

Pick *Koran* vs *Quran* spelling from real query data.

| Keyword | Meaning | Score | Pri | Vol. | Noor URL | Research slug |
| --- | --- | --- | --- | --- | --- | --- |
| Koran lesen lernen für Anfänger | learn to read Quran, beginners | 83 | P0 | n/m | `/de/learn-to-read-quran` | `/de/koran-lesen-lernen` |
| Koran lernen | learn Quran | 81 | P0 | n/m | `/de/learn-quran` | `/de/koran-lernen` |
| Koran Tajwid lernen | learn Quran tajweed | 81 | P0 | n/m | `/de/learn-tajweed` | `/de/koran-tajwid` |
| Koran auswendig lernen | memorise the Quran | 77 | P1 | n/m | `/de/how-to-memorize-quran` | `/de/koran-auswendig-lernen` |
| Koran auf Deutsch mit Übersetzung | Quran in German with translation | 76 | P1 | n/m | `/de/surah` (exists) | `/de/koran-uebersetzung` |

### Malay (`ms`): wave 3, **not a Noor locale yet**

Add the locale with the `add-ui-language` skill before any page. *Hafazan*
(ms) differs from *hafalan* (id).

| Keyword | Meaning | Score | Pri | Vol. | Research slug |
| --- | --- | --- | --- | --- | --- |
| belajar Al-Quran | learn Quran | 81 | P0 | n/m | `/ms/belajar-al-quran` |
| cara membaca Al-Quran dengan tajwid | how to read Quran with tajweed | 81 | P0 | n/m | `/ms/belajar-tajwid` |
| hafazan Al-Quran | Quran memorisation | 77 | P1 | n/m | `/ms/hafazan-quran` |
| terjemahan Al-Quran bahasa Melayu | Malay Quran translation | 76 | P1 | n/m | `/ms/terjemahan-quran` |
| aplikasi belajar Al-Quran percuma | free Quran learning app | 69 | P2 | n/m | `/ms/aplikasi-quran` |

### Wave 4 seeds (validate with Search Console first)

| Lang | Keyword | Meaning | Score | Pri | Noor URL | Warning |
| --- | --- | --- | --- | --- | --- | --- |
| `es` | aprender a leer el Corán | learn to read the Quran | 83 | P0 | `/es/learn-to-read-quran` | Native religious review |
| `es` | Corán en español con traducción | Quran in Spanish with translation | 76 | P1 | `/es/surah` (exists) | — |
| `hi` | कुरान पढ़ना सीखें | learn to read Quran | 83 | P0 | `/hi/learn-to-read-quran` | Also test क़ुरान spelling |
| `hi` | Quran Hindi translation | — | 76 | P1 | `/hi/surah` (exists) | Latin-script query |
| `sw` | kujifunza Qurani | learn Quran | 81 | P0 | `/sw/learn-quran` | Also "kusoma Qurani", "kujifunza tajwidi" |
| `ha` | karatun Al-Qur'ani | reading the Quran | 81 | P0 | `/ha/learn-to-read-quran` | Research slug `/ha/koyon-alqurani` means *learning*, not *reading*: native check needed. Also "yadda ake karatun Al-Qur'ani" (how to read Quran) |


## 3. Transliteration and regional English

Long-tail Latin-script queries from South Asian and global learners. Check
Search Console before building separate pages; most belong as sections of an
existing page.

| Keyword | Markets | Score | Pri | Noor URL |
| --- | --- | --- | --- | --- |
| Quran tilawat check app | BD, PK, IN | 82 | P0 | `/ai-quran-recitation-checker` |
| Quran tilawat correction online | BD, PK, IN | 82 | P0 | `/ai-quran-recitation-checker` |
| sabaq sabqi manzil tracker | PK, IN, BD | 82 | P0 | `/quran-revision` |
| Noorani Qaida lessons online | PK, IN, BD | 82 | P0 | `/noorani-qaida` |
| tajweed makharij practice | Global | 82 | P0 | `/learn-tajweed/makharij` |
| hifz quran, quran tajwid, quran tarjuma | Diaspora / beginners (Arabic-script markets) | — | P2 | Matching English pages |
| quran bangla, quran shikkha (Banglish) | BD, IN | — | P2 | `/bn/...` pages, check intent |
| quran urdu tarjuma, hifz e quran (Roman Urdu) | PK, IN | — | P2 | `/ur/...` pages, check intent |

Spelling variants to watch in English: tajweed / tajwid, hifz / hifdh /
tahfiz, Quran / Qur'an / Koran, surah / sura, ayah / ayat, tafsir / tafseer.


## 4. Country priorities and native seeds

Market hypotheses from the ChatGPT package (no country-level volume
retrieved). Native examples are **unvalidated**.

| Market | Tier | Languages | Native keyword examples | Local requirement | Exec. |
| --- | --- | --- | --- | --- | --- |
| United States | 1 | en, ar, ur, bn, so, es | learn Quran online; Quran for beginners; Quran recitation practice | English first; native pages only when reviewed | P0 |
| United Kingdom | 1 | en, ar, ur, bn, so | learn Quran online; Quran lessons for adults | UK spelling where natural; no near-duplicate US pages | P0 |
| Canada | 1 | en, fr, ar, ur, so | apprendre à lire le Coran; Quran for beginners | French only after native QA | P1 |
| Australia | 1 | en, ar, ur, tr | Quran learning app | Use English base pages | P1 |
| Saudi Arabia | 1 | ar, en, ur, bn | تعلم القرآن؛ حفظ القرآن؛ قراءة القرآن؛ تفسير القرآن | Arabic editor + scholar; MSA vs local wording | P0 |
| UAE | 1 | ar, en, ur, ml, bn | تعلم القرآن الكريم؛ قراءة القرآن أونلاين | No country doorway pages | P1 |
| Qatar | 1 | ar, en, ur, ml, bn | تعلم القرآن؛ حفظ القرآن | Don't duplicate Saudi/UAE pages | P1 |
| Indonesia | 1 | id, ar, en | cara belajar membaca Al-Qur'an; belajar tajwid; hafalan Al-Qur'an | Indonesian reviewers; Kemenag-familiar spelling; light pages | P0 |
| Malaysia | 1 | ms, ar, en | cara belajar Al-Quran; belajar tajwid; hafazan Al-Quran | Needs `ms` locale; JAKIM-familiar terms | P1 |
| Bangladesh | 1 | bn, ar, en | কুরআন শেখার উপায়; কুরআন তিলাওয়াত শুদ্ধ করার উপায়; কুরআনের তাফসির | Bangla-first; tafseer review | P0 |
| Pakistan | 1 | ur, ar, en | قرآن سیکھنے کا طریقہ؛ قرآن تجوید؛ قرآن حفظ | Urdu vs Roman Urdu tested separately; IndoPak script expected | P0 |
| India | 1 | hi, ur, en, ar, bn, ml, ta | क़ुरान पढ़ना सीखें; कुरान का अर्थ | Segment by script, not just Hindi | P1 |
| Egypt | 2 | ar, en | تعلم قراءة القرآن؛ أحكام التجويد؛ تفسير القرآن | Arabic editor + scholar | P1 |
| Turkey | 2 | tr, ar, en | Kur'an öğrenmek; tecvid öğren | Turkish religious-language reviewer | P1 |
| Germany | 2 | de, tr, ar, en | Koran lesen lernen; Koran Übersetzung | Native German copy | P2 |
| France | 2 | fr, ar, en | apprendre à lire le Coran; Coran en français | Native French QA | P2 |
| Nigeria | 2 | en, ha, ar | yadda ake karatun Al-Qur'ani; learn Quran online | Hausa review; low-bandwidth Android | P2 |
| South Africa | 2 | en, ar, ur, af, sw | learn Quran online; Quran for beginners | Don't assume demand for every language | P2 |
| Spanish-speaking | 3 | es, ar, en | aprender a leer el Corán; Corán en español | No translated tafseer without licensed source | P2 |
| Kenya / Tanzania | 3 | sw, en, ar | kujifunza Qurani; kusoma Qurani | Native Swahili QA | P2 |

`so` (Somali), `ml` (Malayalam), `ta` (Tamil) are Noor locales; `af`
(Afrikaans) and `ms` (Malay) are not.


## 5. How to validate (next steps)

1. **Keyword Planner** (or Google Ads API `GenerateKeywordHistoricalMetrics`)
   per country + language: average monthly searches, 12-month trend,
   competition index, top-of-page bid range. Record date and settings.
2. **Manual SERP review** for the top 20 clusters per market: date, location,
   device, top 10 domains, page formats, SERP features (AI Overview, People
   Also Ask, video).
3. **Search Console** after launch: real queries by page, country, device.
   Replace hypotheses with observed queries.
4. Re-score with real data. Remove or merge targets with no demand.
5. Keep one target page per intent; add close variants as sections or FAQs.
