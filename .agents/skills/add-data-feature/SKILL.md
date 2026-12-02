---
name: add-data-feature
description: Use when implementing a new data-backed feature in Noor's web app (dictionary, word-by-word, verb conjugation, bookmarks, AI assistant, tafseer source), or swapping where existing data comes from.
---

# Add a data feature (ports and adapters)

Pages never import Supabase, `fetch` or the file system directly. They call `services.<name>`. This recipe keeps the codebase open for extension without editing existing code.

1. **Port.** Use the interface in `apps/web/src/data/ports/planned-ports.ts` (for example `Dictionary`, `WordByWordReader`, `VerbConjugator`, `BookmarkStore`, `WordAssistant`, `UsageLimiter`), or add one to `quran-ports.ts`. Keep it small, with one job per interface. Document "returns null when not found".
2. **Types.** Reuse `apps/web/src/types/dictionary.ts` and `word.ts`. Store **codes** in data (`"interrogative"`, `"hal"`). Labels belong in `src/i18n/messages/*.json`.
3. **Data source.** Add a loader in `apps/web/src/lib/` (server-only) that reads Supabase or files.
   - Public, unchanging data uses `"use cache"` + `cacheLife("max" | "days")`.
   - Per-user data is read in the browser or in a dynamic route, never in a cached one.
   - Fall back gracefully, for example by returning empty, so an outage never breaks a page.
4. **Adapter.** `apps/web/src/data/adapters/<name>.ts`: `class X implements Port`, with its sources passed to the constructor. Add `<name>.test.ts` with fakes, following `adapters.test.ts` and `tafseer-readers.test.ts`.
5. **Wire it.** Add one line to `Services` and `createServices()` in `apps/web/src/data/services.ts`. When there's no backend, use a Null Object adapter (see `NoTafseerReader`).
6. **Database.** Add a new migration file with Row Level Security on every table: public read for content, own-rows-only for user data. Add a loader to `scripts/sync-supabase.ts` if the data comes from files.
7. **Check.** Run `make check`. Confirm the surah page is still static: `pnpm build` must show `○` for `/en/surah/al-fatihah`.
