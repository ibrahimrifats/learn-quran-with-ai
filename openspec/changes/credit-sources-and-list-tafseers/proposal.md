## Why

QuranEnc.com lets us show its translations if the source, the translation's
name and its version stand where the text is, and the text is shown in full.
We named the source only in Settings, and hid the translators' notes. About 18
translations were also older than the ones QuranEnc publishes now.

Tafseer shows one source per language, chosen by us. The maintainer will add
more to the database, and readers should see them without an app update.

GitHub issue: _to be created by the maintainer_. Requested on 2026-12-22.

**Goals (measurable):**

1. Every screen, copy and share that shows a translation has its credit line.
2. All 77 translations match QuranEnc's current version at each release.
3. A tafseer added to the database is in the reader's list within an hour, with no deploy.

## What changes

| Area | Change |
| --- | --- |
| Data | `pnpm data:translations` downloads the current files and stores `publisher` and `version` |
| Web | One credit line under the surah's title; notes under each ayah; a tafseer picker when there is more than one |
| API | `GET /api/tafseer/sources`, `GET /api/tafseer/sources/{source}/{slug}` |
| Docs | `docs/content-sources.md`; contract §2 and §3 |

## Not in this change

- HadeethEnc and IslamHouse content: we show none.
- QuranEnc's Abu Bakr Zakaria text as a translation. Its notes are the whole
  tafseer, which we already show as tafseer.
