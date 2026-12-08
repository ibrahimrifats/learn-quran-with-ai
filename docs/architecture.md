# Architecture

This document explains how the web app (`apps/web`) is built, and how to
add features without breaking what already works. It's for contributors.

## The idea in one picture

```
 Pages / components            app/, components/        (UI: React, Next.js)
        │  depend on
        ▼
 Ports (interfaces)            data/ports/              (what the UI needs)
        ▲  implemented by
        │
 Adapters (classes)            data/adapters/           (how it is done)
        │  use
        ▼
 Sources                       lib/quran-data, lib/supabase, files, APIs

 Composition root              data/services.ts         (wires adapters to ports)
```

Pages call `services.surahs.list("bn")`. They never import a file reader,
Supabase or an HTTP client. Only `data/services.ts` decides which adapter
backs each port.

## SOLID, applied here

| Principle | Where you see it |
| --- | --- |
| **S**ingle responsibility | `QuranSurahCatalog` only lists surahs; `QuranScriptureReader` only builds a surah with its translation. |
| **O**pen/closed | A new feature is a new port, a new adapter and one line in `services.ts`. Existing code doesn't change. |
| **L**iskov substitution | Any `SurahCatalog` (files, Supabase, a fake) can replace another, because each one honours the documented contract ("returns null when not found"). |
| **I**nterface segregation | Small ports (`SurahCatalog`, `TafseerReader`, …) instead of one large repository. |
| **D**ependency inversion | Adapters receive their sources through the constructor (see `adapters.test.ts`, which uses fakes). |

The same pattern already powers recitation checking: `PronunciationEngine`
has a real engine and a mock behind `createPronunciationEngine()`.

## Other rules that keep it open

- **Data holds codes and the UI holds labels.** Data stores `"interrogative"`
  or `"hal"`, and the visible label comes from `src/i18n/messages/{code}.json`.
  A new language never touches data, and new data never touches code.
- **Contracts handle any count.** A verb can have 24 forms or 40. A word can
  have any number of senses, inflections and examples. New kinds of data are
  new rows, not new types.
- **Optional fields for gradual data.** Word data can arrive without audio or
  roots first, and the UI shows what exists.
- **Graceful fallback.** Every adapter falls back instead of failing: English
  when a translation is missing, the built-in surah list when Supabase is
  down.
- **Server cache first.** Public data is read through `"use cache"`, and
  user-specific data is read in the browser or in dynamic routes only, so
  pages stay fast for everyone.

## Add a feature: the recipe

Example: the dictionary.

1. **Contract.** The types already exist in `src/types/dictionary.ts`, and the
   port `Dictionary` in `data/ports/planned-ports.ts`.
2. **Data.** Add a migration in `apps/web/supabase/migrations/` (sketch
   below) and a script in `scripts/` to load the data.
3. **Adapter.** In `data/adapters/supabase-dictionary.ts`, write
   `class SupabaseDictionary implements Dictionary`. Test it with a fake
   client, as `adapters.test.ts` does.
4. **Wire it.** Add `dictionary: new SupabaseDictionary(client)` to
   `services.ts`.
5. **UI.** Build pages and components that call `services.dictionary`. Add
   the labels to `en.json` first, then translate.

Nothing in steps 1–4 changes the UI, so features can land a piece at a time.

## Planned features and their contracts

All of these are typed and documented. None is implemented or visible yet.

| Feature | Contract |
| --- | --- |
| Word-by-word meaning in the reader | `WordByWordReader`, `QuranWord` |
| Word info: class (noun, verb, interrogative, adverb…), role (hāl…), root | `QuranWord.partOfSpeech`, `.grammaticalRoles`, `.root` |
| Arabic ⇄ any-language dictionary, with or without harakat | `Dictionary.search` with `vowels: "ignore"` |
| "Quran dictionary" (only words in the Quran) | `DictionaryQuery.scope = "quran"` |
| Same-root words | `Dictionary.findByRoot` |
| Plural and other noun forms | `DictionaryEntry.inflections` |
| Example sentences with audio | `ExampleSentence.audioUrl`, `.source` (links to an ayah) |
| Verb forms (past, present, imperative, verbal noun…) | `VerbConjugator`, `VerbConjugation` |
| AI assistant per word, with quick questions | `WordAssistant.ask` (streams), `.quickPrompts` |
| Daily AI limit ("5/5") | `UsageLimiter` |
| Bookmarks | `BookmarkStore` |

Voice search and the Arabic keyboard are UI only. They produce a text query
for `Dictionary.search`.

## Database sketch for the dictionary (not created yet)

```sql
roots          (id text pk, letters text)
lemmas         (id text pk, lemma text, lemma_plain text, part_of_speech text,
                root_id text references roots, audio_path text)
lemma_senses   (lemma_id, language_code, gloss, note)       -- many per lemma
inflections    (lemma_id, kind, arabic)                     -- plural, dual…
examples       (lemma_id, arabic, translation, language_code, audio_path,
                surah, ayah)                                -- optional ayah link
verb_forms     (lemma_id, name, person, number, gender, voice, arabic)
quran_words    (surah, ayah, position, arabic, lemma_id, root_id,
                part_of_speech, roles text[])               -- 77k rows
word_glosses   (surah, ayah, position, language_code, gloss)
bookmarks      (user_id references auth.users, target jsonb)  -- RLS: own rows
ai_usage       (user_id, feature, day, used)                   -- RLS: own rows
```

Search with or without harakat works through `lemma_plain`, the same text
with harakat removed and alef forms normalised. It gets a `pg_trgm` index,
so `ذهب` finds `ذَهَبَ` quickly. User tables (bookmarks, AI usage) get the
same row-level security as `profiles`.

## Where the AI runs

The `WordAssistant` port hides the model. The first adapter can call an API
from a Route Handler. Later it can call the FastAPI service from the
roadmap. The UI doesn't change either way.

## Native apps (iOS and Android)

The apps live in their own repos (`noor-quran-iOS-app`, `noor-quran-android-app`).
They read the same static files, routes and tables as the web, through one
contract this repo owns: `docs/api/mobile-contract.md`, `docs/api/openapi.yaml`
and the fixtures in `data/contract/fixtures/` (ADR 0008). If a change touches
a file listed there, update the contract in the same pull request and run
`pnpm data:mobile-contract`. If it changes UI text the apps show, run
`pnpm data:mobile-strings`.

## Built for millions of readers

The aim is the same as large feeds like Instagram or Pinterest: **most requests should never reach application code.** Each layer answers what it can, and only misses go one layer deeper.

```
Browser cache  →  CDN (Cloudflare / Supabase Storage)  →  Next.js cache  →  app code  →  Supabase
   most hits          most remaining hits                   rare             rarer        rarest
```

| Decision | Why it scales |
| --- | --- |
| **Surah pages are the same HTML for everyone.** No cookies or query string are read on the server. | One render serves every visitor. A CDN can cache each page, so a traffic spike hits the CDN, not the server. |
| **Popular surahs are prerendered at build time; the rest on first visit (ISR).** | Builds stay short, and every page is still static after its first view. |
| **Reader settings are applied by CSS, set before paint by an inline script** (`data-reader-*` on `<html>`). | Per-person display without per-person HTML, and no layout shift (CLS). |
| **A non-default translation is one ~20–60 KB file from the CDN.** | Only readers who change the translation pay for it, and the file is cached at the edge. |
| **Quran data is per-surah static JSON** (`public/quran` or a CDN via `NEXT_PUBLIC_QURAN_DATA_BASE_URL`), with long cache headers. | Static files are the cheapest thing on the internet to serve. There's no database read on the reading path. |
| **Only the visitor's language is sent:** one `messages/{code}.json`, plus the translation list only when Settings opens. | Pages stay small, so they're fast on slow phones (good LCP and INP). |
| **Server data reads use `"use cache"`** (`cacheLife("max")` for Quran text, `"days"` for tafseer). | Supabase is asked once per item, not once per visitor. |
| **Login state is read in the browser.** | Signed-in users don't make pages dynamic. |
| **User writes are throttled:** last seen at most every 5 minutes, enforced both in the browser and in the database. | Database writes grow with active users, not with page views. |
| **The AI runs on the device** (TajweedFormer in the browser). | Recitation checking costs no server CPU, however many people practise. |
| **The check's per-chunk work is O(new audio), not O(take).** `StreamingCtcDecoder` decodes only each chunk's heads (never `chunk.decoded`, which re-decodes the whole take), the take asks for only `log_probs` and `conf`, and the judge reuses its DP tables. | A 10-minute take costs the main thread as little per chunk as the first second, so slow phones keep up instead of falling further behind. |
| **Pages are cross-origin isolated** (COOP `same-origin` + COEP `credentialless`, `CROSS_ORIGIN_ISOLATION=off` drops them) and the SDK runs with `threads: 'auto'`. | The model uses several cores on Chrome/Firefox phones with 4+ cores; Safari ignores `credentialless` and stays on one thread. |
| **Each phone learns its own speed** (`device-profile.ts`: EWMA of p95 lag ÷ chunk length, in localStorage only). A slow phone gets the 480 ms context `c24_l72`. | Fewer engine calls and verdict updates per second where the CPU is short, with no server and no data leaving the device. |
| **Tafseer loads when the sheet opens** (`/api/tafseer/{lang}/{slug}`, ranges, not one copy per ayah). | Surah pages carry no tafseer, so long surahs stay small; the route is CDN-cached like a static file. |
| **The reader renders all ayat but paints only what's on screen** (`content-visibility: auto`), and each ayah row is memoised with primitive props. | Al-Baqarah's 286 rows cost layout only near the viewport; a recognised word, a bookmark or a play press re-renders one or two rows, not 286. |

## Offline

Reading works without internet, in two layers that live in Cache Storage
(names in `src/lib/offline/cache-names.ts`, mirrored in `public/sw.js`):

| Cache | Holds | Lifetime |
| --- | --- | --- |
| `noor-{version}-pages` | Home, surah list and all 114 surah pages in the reader's language | Replaced on each release, because the HTML points at that build's JS chunks |
| `noor-data-v1` | The chosen translation, downloaded tafseer and recitation audio (with word timings) | Survives releases: the data does not depend on the code. Bump the suffix only if its format changes |

- **The Quran downloads by itself.** `OfflinePackStarter` (in the locale
  layout) runs when the page is idle, skips Data Saver and 2G, and fetches
  one file at a time, each only once the browser is idle again, so it never
  competes with what the reader is doing (a click is never queued behind it).
- **Tafseer and audio are the reader's choice.** Settings → Offline & storage
  shows each size first (`/api/offline/{locale}` for tafseer,
  `public/quran/audio-sizes.json`, built by `pnpm data:audio-sizes`, for audio:
  about 1.6 GB for the whole Quran, so audio is chosen per surah).
- **Downloads are idempotent and resumable** (`runPack`): a URL already
  cached is skipped, a failure doesn't stop the rest, and an interrupted job
  continues on the next run. Running it twice is always safe.
- **The service worker only reads; the page writes.** It answers downloaded
  data from `noor-data-v1` (audio with proper `206` byte ranges, which Safari
  needs) and otherwise lets requests go to the network untouched, so nothing
  is cached that the reader didn't ask for.
- **Navigation is stale-while-revalidate**: a page already on the device is
  shown at once while the network refreshes it in the background for the
  next visit; a page seen for the first time comes from the network, with
  the offline page as the last resort.
- The AI model is stored by Quran Lab's SDK on its own origin; Settings
  shows its size and can delete it (`removeModels()`).

### What to add as traffic grows

1. **A CDN in front of the server** (for example Cloudflare). It honours the `Cache-Control` headers Next.js sends for static and ISR pages.
2. **Quran JSON on object storage** (`pnpm data:sync`, then set `NEXT_PUBLIC_QURAN_DATA_BASE_URL`), so the app server never serves those files.
3. **Several app instances behind a load balancer.** The app keeps no per-user state, so instances are interchangeable. When there's more than one, share the Next.js cache between them (a custom cache handler, for example Redis) so each page renders once overall rather than once per instance.
4. **Supabase:** pooled connections and read replicas once signed-in features grow. The reading path doesn't depend on the database.
