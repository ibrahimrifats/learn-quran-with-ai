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
