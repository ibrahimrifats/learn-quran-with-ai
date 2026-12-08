## Why

Readers asked for more than Arabic + translation: a **transliteration** line
(hidden by default, switched on in Settings), **word by word** meaning,
**grammar** (word class, root, i'rab) and **tadabbur** context (surah
introduction, ayah themes and topics). The maintainer also asked us to
**curate**: offer a small, verified set, not every resource that exists.

GitHub issue: _to be created on approval_ (`gh` is not installed here).

Maintainer decisions (2026-12-08):
- **QUL (qul.tarteel.ai) is a trusted source.** Its resources may be imported
  and published. Each manifest entry records the license as shown on QUL
  ("Not yet confirmed") plus `approvedBy: maintainer, 2026-12-08`, and keeps
  QUL's attribution.
- **Cover the app's languages, not only English and Bengali.** Word by word
  and transliteration follow the reader's language across all **57 languages
  / 77 translations** the app ships.

**Goals (measurable):**

1. **Surah page stays static and light.** `pnpm build` keeps the surah route
   `○`/`◐` (INVARIANT 6). Surah first-load JS grows by **≤ 4 KB gzip**; word
   and grammar data are fetched per surah only when the reader turns them on.
2. **Per-surah payload.** Al-Baqarah word data (transliteration + one gloss
   language) **≤ 120 KB gzip**; a word's grammar card opens in **< 100 ms**
   after its surah file is cached.
3. **Every row is traceable.** Each record keeps its source id; each dataset
   has a manifest entry (source, author, edition, version, license,
   attribution, download date, SHA-256). Nothing ships whose license is
   "pending verification".
4. **Integrity.** Tests prove: every `surah:ayah:word` ref exists in our
   Uthmani text (same word count per ayah), Arabic is NFC-stable and unchanged
   from the raw file, no empty roots/lemmas are invented.

## Source and license findings (checked 2026-12-08)

| Source | What | License | Can we ship it? |
| --- | --- | --- | --- |
| quran.com API (`api.qurancdn.com`, already used for IndoPak) | WBW transliteration, WBW gloss (9 languages), word audio | Same terms as our IndoPak text | **Yes**, no sign-in |
| QUL (qul.tarteel.ai): transliteration, WBW translations, morphology, topics, themes, surah info | same data family | "Licence: Not yet confirmed" on every page; download needs a QUL account | **Yes, trusted by the maintainer (2026-12-08).** Download needs the maintainer's QUL sign-in |
| Quranic Arabic Corpus v0.4 | morphology (root, lemma, stem, POS, features) | GNU GPL + file header: verbatim copies only, "CHANGING IT IS NOT ALLOWED"; use allowed in apps with source named + link to corpus.quran.com; download needs a contact e-mail | **Yes, with care.** Raw file kept verbatim; our JSON is a derived work carrying the notice. Needs the maintainer's e-mail to download |
| QAC treebank / dependency graphs | syntax trees | No download offered | **No**: not available as data |
| MASAQ v5 (Mendeley, DOI 10.17632/9yvrzxktmr.5) | morphology + i'rab, 20 columns per segment | **CC BY 4.0** | **Yes**, with attribution. File list didn't load in the fetch; the download has to be done by hand |

**Tadabbur `reflections.json` / `questions.json`:** these stay **empty
placeholders**. INVARIANT 2 forbids AI-generated religious content, and there
is no verified source for them yet. If AI learning prompts are wanted later,
that is a separate proposal kept apart from scholarly content.

## What changes

| Area | Change |
| --- | --- |
| Raw data | `data/raw/{source}/{version}/` committed byte-for-byte, with `LICENSE`/`NOTICE` and SHA-256 (QAC kept verbatim) |
| Normalized data | `data/quran/{tadabbur,morphology,grammar,metadata}/*.json` in the layout requested, plus per-surah split files under `apps/web/public/quran/words/{surah}.json` and `grammar/{surah}.json` for the reader |
| Scripts | `scripts/build-words.ts` (quran.com), `scripts/build-morphology.ts` (QAC → normalized), `scripts/build-grammar.ts` (MASAQ → i'rab), `scripts/validate-quran-data.ts` (report) |
| Ports | Implement the planned `WordByWordReader`; add `GrammarReader`, `TadabburReader` |
| Settings | **Show transliteration** (off by default) and **Show word by word** (off), applied as `data-reader-*` attributes like the existing toggles |
| UI | Transliteration line under each ayah; tap a word → small card (gloss, transliteration, root, lemma, POS, i'rab, source). No other redesign |

## Language coverage (57 languages, 77 translations)

No source has word-by-word data in all 57 languages, and glosses are never
machine-translated or AI-generated (INVARIANT 2). So each language gets the
best **verified** data, and the rest fall back visibly:

| Data | Languages with a verified source today | Everyone else |
| --- | --- | --- |
| WBW gloss | quran.com: en, bn, ur, hi, id, fa, ta, tr, inh; QUL adds fr, de and others listed there | English gloss, labelled "English" |
| Transliteration | QUL: English (Latin), Turkish, Telugu | English (Latin) |
| Surah info (tadabbur) | QUL: en, id, it, ml, ta, ur | English |
| Ayah themes | QUL: English | English |
| Morphology / i'rab | Language-neutral codes; labels via `messages/{code}.json` in all 57 | — |

Adding a language later = one data file + one manifest entry; no code change.
The build prints a coverage table (language → which data is native vs
fallback) into the validation report.

**Curated v1 set:** transliteration; WBW gloss in every language above with
English fallback; QAC morphology; MASAQ i'rab; QUL surah info, ayah themes
and ayah topics as tadabbur context (labelled as context, not scholarly
tadabbur).
**Out of scope:** treebank graphs, reflections/questions, Ramadan planner,
UI/UX redesign (announced as "coming soon" separately).
