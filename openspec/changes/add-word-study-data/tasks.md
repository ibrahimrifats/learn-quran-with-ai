## 0. Blocked on the maintainer
- [x] 0.1 Approve option A and the curated v1 set (maintainer: "continue", 2026-12-08)
- [ ] 0.2 Download QAC v0.4 (needs your contact e-mail) into `data/raw/qac/0.4/`
- [ ] 0.3 Download MASAQ v5 from Mendeley into `data/raw/masaq/5/`
- [x] 0.4 QUL accepted as trusted (maintainer, 2026-12-08)
- [ ] 0.5 Download QUL files with the maintainer's account into `data/raw/qul/{slug}/` (WBW translations, transliterations, morphology, topics, themes, surah info)

## 1. Raw data and manifest
- [ ] 1.1 `data/raw/**` with NOTICE + SHA-256; `data/quran/metadata/dataset-manifest.json`
- [ ] 1.2 Test: raw files match their recorded checksums

## 2. Word by word + transliteration (quran.com)
- [x] 2.1 `scripts/build-words.ts` → `public/quran/words/{surah}.json` (transliteration + gloss per language with a verified source)
- [ ] 2.2 Language coverage table (native vs English fallback) for all 57 languages
- [x] 2.3 Word count per ayah must equal our Uthmani text, or the build stops (`scripts/words/align-words.ts` + tests)
- [ ] 2.4 `WordByWordReader` adapter: deferred. The reader loads word files in the browser only when a toggle is on (like IndoPak and chosen translations), so no server port is needed yet; add it with the word card (grammar) or a server-rendered word page

## 3. Morphology (QAC) and grammar (MASAQ) — on hold (maintainer, 2026-12-08: tadabbur first)
- [ ] 3.1 `scripts/build-morphology.ts` → `data/quran/morphology/*.json` + indexes
- [ ] 3.2 `scripts/build-grammar.ts` → `data/quran/grammar/{irab,syntax}.json`; `dependency-graphs.json` = `[]` with reason in `sources.json`
- [ ] 3.3 `GrammarReader` adapter + tests (ref integrity, Arabic unchanged, no invented roots)

## 4. Tadabbur scaffolding
- [x] 4.1a Surah introductions: `scripts/build-surah-info.ts` from quran.com Chapter Info (Maududi, Tafhim al-Qur'an; en, ur, ta, ml — all 114 each; Italian skipped, no text). Raw responses in `data/raw/quran-com/chapter-info/`
- [x] 4.1b Tadabbur sheet on each ayah: ayah + surah introduction, source credit, English fallback notice
- [ ] 4.1c QUL ayah topics and ayah themes (needs the QUL download)
- [ ] 4.2 `reflections.json` / `questions.json` stay empty (no verified source; no AI content)
- [ ] 4.3 `TadabburReader` adapter: deferred, loaded in the browser like word data (see 2.4)

## 5. Reader
- [x] 5.1 Settings: Show transliteration, Show word by word, word-meaning language (default off / app language → English). Not CSS attributes: the data is fetched only when on
- [x] 5.2a Transliteration line + meaning under each word; labels in `en.json`; `dir="auto"` per meaning
- [ ] 5.2b Word card on tap (needs morphology, section 3)
- [ ] 5.3 Privacy page unchanged (no new data collected); attribution on the About/credits page

## 6. Review
- [ ] 6.1 Validation report; build shows surah route `○`/`◐`; measure goals 1–2
- [ ] 6.2 ADR 0008 (word-study data as static JSON with provenance)
