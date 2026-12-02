# Outreach, community and competitors

Part of `docs/seo/`. Pillars and the "no link schemes" rule are in
`strategy.md` §13.

**Status: no partnership, backlink or listing is confirmed.** Every row below
is a prospect from desk research (Dec 2026). Confirm contact routes, fit and
each institution's policy before contacting anyone.


## 1. Principles

- Offer something useful first: a free classroom tool, a review copy, a
  reproducible benchmark, credited translation work. Never ask only for a
  link.
- No paid links, link exchanges, PBNs, automated guest posts, mass emails or
  anchor-text requests.
- Never imply endorsement by a scholar, university or source project.
- Contact one real organisation at a time, with a specific proposal.
- Get consent before using anyone's name, logo or feedback publicly.
- Track every contact (date, person, proposal, outcome) in one shared sheet.
- Outreach claims must match `README.md` evidence rules: no invented user
  counts or accuracy numbers.


## 2. Link and partnership prospects

From the ChatGPT package, with Gemini's pillars merged in.

| Organisation / resource | Website | Market | Possible collaboration | Difficulty | Pri | Caution |
| --- | --- | --- | --- | --- | --- | --- |
| Islamic Foundation Bangladesh | https://islamicfoundation.gov.bd/ | Bangladesh | Review of Bangla learning pages; local expert referral | High | P1 | Domain timed out during research; reachability unverified |
| International Islamic University Malaysia (IIUM) | https://www.iium.edu.my/ | Malaysia / intl. | Arabic/Islamic studies reviewer; student pilot; Malay review (once `ms` exists) | High | P1 | Fit inferred, not confirmed |
| Islamic University of Madinah | https://iu.edu.sa/en-us | Saudi Arabia / intl. | Arabic educational review; accessibility feedback; student pilot | High | P1 | Fit inferred |
| Al-Azhar e-learning portal | https://contact.azharegypt.edu.eg/ | Egypt / Arabic | Arabic and Quranic educational review | Very high | P2 | Contact routes need manual check |
| Quranic Arabic Corpus (Univ. of Leeds) | https://corpus.quran.com/ | Global / research | Discuss annotation method; correct citation of their data | High | P1 | Not a link target by default; respect data terms; no implied endorsement |
| Quran Foundation API ecosystem | https://api-docs.quran.com/docs/api-reference/ | Global / developer | Data integration, connected-apps programme, provenance reference | Medium–high | P1 | OAuth-based; keep secrets on the server |
| QuranReflect | https://quranreflect.com/ | Global / community | Reflection / learning resource exchange | Medium–high | P2 | Also a competitor; assess fit carefully |
| Bayyinah | https://bayyinah.tv/ | Global / English–Arabic | Teacher feedback; complementary free practice | High | P2 | Commercial provider; don't assume interest |
| Local mosques and Muslim student associations (MSAs) | Research per city | US, UK, CA, AU, BD, MY… | Free workshop, family pilot, teacher feedback | Medium | P1 (P0 in Gemini) | Identify real organisations one by one |
| University Arabic / Islamic studies / speech research departments | Per institution | Global | Content review, language QA, student usability study, recitation benchmark review | High | P1 | Ethical review before any study with people |
| Islamic schools and weekend madrasahs | Per city | Global | Classroom use, printable memorisation plans, links to surah pages | Medium | P0 | Child-safety and privacy design first for anything aimed at children |
| QuranEnc | https://quranenc.com/en/ | Global | Source partner for translations; correct attribution | Medium | P1 | Treat as source, not competitor; check each translation's licence |
| Tanzil | https://tanzil.net/ | Global | Text source; attribution and link-back as its licence requires | Low | P1 | Licence: text must not be changed |


## 3. Community and launch channels

Launches test interest and bring contributors. They are not educational
authority. Share only substantial, working product updates.

| Channel | Angle | When |
| --- | --- | --- |
| Hacker News (Show HN) | Engineering: on-device Quran recitation analysis, offline PWA, caching 56 locales for millions, RTL typography | After the AI method page and benchmark exist |
| Product Hunt | Free, private Quran learning PWA in 56 languages | After install flow and `/install` page are polished |
| dev.to, Hashnode | Technical deep dives: low-end Android INP, static surah pages with Cache Components, ports-and-adapters data layer | Any time; one solid post per quarter |
| Arabic NLP and speech communities | Recitation benchmark method, evaluation data (no personal audio) | With the benchmark |
| Reddit: r/opensource, r/learn_arabic, r/MuslimTechnologists, r/islam | Ask for feedback, not promotion; follow each subreddit's rules | After launch; r/islam only if its rules allow tool posts |
| GitHub awesome-lists: `tarekeldeeb/awesome-islamic-open-source-apps`, awesome-pwa lists | Honest listing via pull request | After README is complete; check licence requirements of each list (Noor is source-available, not OSI open source) |
| Language communities (Bangla, Urdu, Indonesian, Arabic) | Recruit credited native editors and reviewers | Before each language wave |
| Teachers and madrasahs | Free practice between lessons; consented feedback | Wave 1 onward |
| WhatsApp / family sharing | Share buttons on surah and ayah pages (no tracking pixels) | Product decision; Gemini sees this as key for 10M scale |


## 4. GitHub repository description and topics

Repository: `github.com/ibrahimrifats/learn-quran-with-ai`.

**Licence wording.** The code is PolyForm Noncommercial (source-available).
Both research reports say "open source"; that term means an OSI licence. Use
"source-available" or "free and open code" in descriptions unless the
licence changes. Keep the code licence separate from the Quran text,
translation, tafseer, audio and model licences.

**Suggested description** (merged from both reports, corrected to real
facts):

> Noor: free Quran learning web app (PWA). Read in 56 languages with 77
> verified translations, practise recitation with private on-device AI, and
> memorise offline. No ads, no paywall. Source-available.

**Suggested topics** (add only ones that describe the code today):

| Topic | Fits today? |
| --- | --- |
| `quran` | Yes |
| `quran-learning` | Yes |
| `islamic-education` | Yes |
| `tajweed` | Yes, if tajweed features ship in the recitation engine |
| `hifz` | Yes (memorise mode) |
| `arabic-learning` | Partly; better after vocabulary features |
| `pwa`, `progressive-web-app`, `offline-first` | Yes (manifest + service worker) |
| `nextjs`, `react`, `typescript`, `tailwindcss` | Yes |
| `multilingual`, `i18n`, `rtl` | Yes |
| `speech-recognition`, `on-device-ai` | Yes (recitation feedback) |
| `accessibility` | Only after an accessibility audit |
| `open-source` | **No** (licence is source-available) |
| `spaced-repetition`, `arabic-nlp`, `quranic-arabic` | Later, when features exist |

**README checklist** (combined from both reports):

1. One-line description, live demo link, install badge.
2. Screenshots or short video with captions.
3. Feature matrix: available / beta / planned.
4. Language coverage matrix (UI, translation, tafseer, AI).
5. Content sources and licences (link to `/sources`).
6. AI scope, limits and benchmark method; "never issues fatwas, does not
   replace a teacher".
7. Privacy: recitation audio stays on the device.
8. Architecture summary and setup (`make setup`, `make dev`).
9. Contributing tracks: translators, Arabic/Tajweed reviewers, engineers.
10. Links to Discussions (localization, text verification, roadmap),
    releases and changelog.


## 5. Competitor table

Feature facts as stated by each product's own site or store listing in
Dec 2026. **No traffic, keyword or backlink metrics were measured.** Rows
marked *unverified* need a manual audit before any public comparison. Store
download counts and ratings are self-reported, not audited users.

| Competitor | Category | Positioning (as observed) | Noor's angle | Status |
| --- | --- | --- | --- | --- |
| Quran.com | Reader / reference | Free, open-source reader: translations, tafseer, audio, search, word-by-word | Guided learning, private recitation feedback, memorisation, coverage matrix | Verified (quran.com/support) |
| Tarteel | AI recitation / hifz | Follow-along, voice search; mistake detection, hidden verses, goals and error history in Premium | Same core practice free, in the browser, with published limits | Verified (support.tarteel.ai) |
| Quran Majeed | Mobile reader | Text, audio, translations, tafseer, broad Muslim utilities | Browser-first learning, source transparency | App Store listing |
| Muslim Pro | Muslim super-app | Quran, tajweed colours, lessons, prayer tools | Learning depth, no paywall | Official feature page |
| Quranly | Daily habit | Reading goals, streaks | Goals plus understanding and recitation practice | Official site |
| Learn Quran Tajwid | Tajweed course app | Structured lessons, tests, recording, placement | Web-indexable lessons, free AI feedback | Play listing; **package ID differs between research files, verify** |
| Learn Quran Tafsir | Tafseer app | Search, tafseer (listing says 5 tafsirs in 2 languages) | Bangla tafseer + provenance + 56-language UI | Play listing |
| Quran Companion | Daily routine | Khatmah plans, notes, offline | Recitation feedback, multilingual | Official site |
| QuranEnc | Translation library | 80+ languages (self-reported), APIs | Partner/source, not rival | Official site |
| Tanzil | Text source | Verified text with strict licence | Source; follow licence exactly | Licence checked |
| Quranic Arabic Corpus | Research / morphology | Word annotation, syntax, ontology | Beginner explanations, cited | Docs checked |
| QuranWBW | Word-by-word | WBW translation, transliteration, audio, morphology | Novice lessons, recitation AI | Official site |
| KSU Electronic Mushaf (Ayat) | Academic reader | Text, recitations, tafseer | Interactive learning | Official site |
| QuranReflect | Reflection community | Ayah reflections with scholarly oversight | Structured learning companion | Official site |
| QuranicAudio | Audio library | Many reciters, downloads | Practice around licensed audio | Official site |
| Quran Central | Audio + reader | Free, no ads, offline, memorisation repeat, Noorani Qaida | Multilingual learning + AI practice | Official site |
| Alim.org | Islamic reference | Quran, hadith, tafseer, translations | Focused learning, clearer provenance | Official site |
| Bayyinah TV | Paid courses | Quran study and Arabic courses | Free practice companion; link out | Official pages |
| Studio Arabiya | Paid courses | Quran, Tajweed, Arabic, hifz classes | Free practice between lessons | Course catalogue |
| Mishkah Academy | Teacher-led | Personal tutors, adults and children | Free revision and practice | Official site |
| Athan Academy / IslamicFinder | Teacher-led app | Structured classes | AI as supplement between sessions | Play listing |
| Quran for Android | Open-source app | Open-source Android reader | Web/PWA + recitation AI | Repo known; status to recheck |
| Quran Foundation APIs | Data / API | Content, search, tafseer, audio APIs | Possible data source | Docs checked |
| Quran Explorer | Reader | Long-running online reader | Beginner learning, AI practice | *Unverified* |
| Quranic (quranic.com) | Quranic Arabic learning | Structured Arabic learning | Free vocabulary and roots | *Unverified* (domain and features) |
| Quran Academy | Online lessons | Teacher-led classes | Free self-study | *Unverified* (domain) |
| Understand Quran Academy | Arabic / understanding courses | Quran comprehension courses | Free vocab and grammar lookup | *Unverified* |
| Noor Academy | Online Islamic education for children | Family learning | Only after child-safety design | *Unverified* (also a name clash with "Noor") |
| Online Quran tutoring marketplaces | Teacher marketplace | "online Quran classes" intent | Don't target live-teacher terms as main promise | Category, varies by country |
| Quranic Arabic apps (store search) | Language-learning apps | Store keyword competitors | ASO only if a store build exists | Category |

### Regional sites Gemini flagged (third-party estimates, not verified)

Gemini quoted Similarweb rank estimates (Sept–Oct 2026). Use only as a hint
of who ranks locally; never quote them as facts.

| Site | Market signal | Note |
| --- | --- | --- |
| Islamweb.net | Strong in Egypt / Arabic | Fatwa and Quran portal; not an interactive learning app |
| SurahQuran.com | Arabic surah index, Egypt | Static Arabic reading |
| Sunnah.com | Pakistan / South Asia | Hadith, adjacent |
| MyIslam.org | US English beginners | Shallow sessions per Gemini's data |
| TafsirWeb.com | Indonesia | Text-heavy tafseer |
| Quran411.com | India | Older UX; self-reports learner numbers |
| HolyQuran.net | Jordan / Arabic | Low engagement per Gemini's data |
| ClearQuran.com, IslamicStudies.info | English translation niche | Static pages |
| alquran.my | Malaysia | Local competitor to check |

Gemini also cited GitHub star counts for open-source Quran projects (e.g.
quran.com frontend and iOS repos, community readers). Treat them as a
snapshot; recheck before quoting.


## 6. Name note

"Noor" is a common name. "Noor Academy" (nooracademy.com) is listed above as
a possible competitor. Brand searches may collide. Use "Noor – Learn Quran
with AI" in titles and listings until brand search volume can be checked in
Search Console.
