## Options

### A. Static per-surah JSON in `public/quran/` (recommended)

Build scripts turn raw sources into `public/quran/words/{surah}.json` and
`public/quran/grammar/{surah}.json`, the same pattern as `arabic-indopak`
(ADR 0004). The full normalized `data/quran/**` set (word-roots, ayah-lemmas,
indexes…) is the reviewable source of truth; the per-surah files are cut from it.

- Latency: one cached file per surah, served by CDN/service worker; works offline.
- Bundle: 0 KB of data in JS; fetched only when the toggle is on.
- Cacheability: immutable, versioned by manifest hash. Surah page stays static.
- i18n/RTL: data holds codes (`"N"`, `"hal"`), labels come from `messages/*.json`.
- Cost: none at runtime. Repo grows ~15–25 MB (raw + normalized).

### B. Supabase tables (`words`, `morphology`, `irab`)

- Good for search by root/lemma later (the dictionary).
- Each reader tap is a DB round trip unless cached; RLS and migrations needed;
  costs grow with readers; offline needs extra work.

### C. Live calls to the quran.com API from the browser

- Least work, but a third-party dependency per reader, no offline, no
  provenance control, and no grammar data.

**Recommendation: A** now; B later only for dictionary search across roots.

## Data shapes (normalized)

```jsonc
// morphology/word-morphology.json — one row per segment, provenance kept
{ "ref": "2:255:3", "segment": 1, "source": "qac-0.4", "sourceId": "(2:255:3:1)",
  "form": "ٱللَّهُ", "pos": "PN", "features": ["NOM"], "lemma": "{ll~ah", "root": "Alh" }
// grammar/irab.json
{ "ref": "2:255:3", "source": "masaq-5", "sourceId": "...", "role": "mubtada", "irabAr": "..." }
```

Morphology from QAC and MASAQ are never merged into one row: each row names
its source. Missing values are absent, never guessed.

## Validation report

`scripts/validate-quran-data.ts` writes `data/quran/metadata/validation-report.json`:
refs not found, word-count mismatches per ayah, rows with no root where the
source has one, Unicode normalisation changes (must be 0), file checksums.
