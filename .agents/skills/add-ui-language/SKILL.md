---
name: add-ui-language
description: Use when adding a new interface language to Noor, translating new UI text keys into existing languages, or fixing a translation.
---

# Add or update an interface language

Interface text is one JSON file per language: `apps/web/src/i18n/messages/{code}.json`. `en.json` is the source of truth. Quran translations are separate, in `public/quran/`, built by `pnpm data:translations`.

## New text keys

1. Add the key to `en.json` first.
2. If it has a value, such as a name or a number, write it with a `{placeholder}` and add a formatter function in `src/i18n/ui-text/build-ui-text.ts`.
3. Other languages fall back to English automatically. When translating, insert the key at the same place in each file and change nothing else.

## New language

1. Add the language to `SUPPORTED_LANGUAGES` in `src/config/languages.ts`: code (ISO 639-1, else 639-3), English name, native name, flag, `direction`.
2. Create `messages/{code}.json` with the same keys as `en.json`.
3. Plurals use that language's CLDR categories, and `"other"` is always required. Check them with `node -e "console.log(new Intl.PluralRules('ar').resolvedOptions().pluralCategories)"`.
4. RTL languages need nothing extra: layout uses logical CSS (`ms-`/`pe-`/`text-start`). Check it in a browser.

## Rules (enforced by `messages.test.ts`)

- Keep every `{placeholder}` exactly.
- Lists keep the same number of items.
- No keys that `en.json` doesn't have.
- "Noor" stays untranslated.
- Use the terms speakers actually use for surah, ayah, juz and tafseer.

Run `make test`. Translations drafted by AI need a native speaker's review; say so in the pull request.
