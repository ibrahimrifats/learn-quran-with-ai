# Translating Noor

Noor's interface text (buttons, labels, messages) lives in one JSON file per
language in [`messages/`](messages/). You don't need to know any code to
improve a translation.

Quran text and surah names are separate. They come from QuranEnc and
quran.com, in `public/quran/` (see `scripts/`), not from these files.

## Fix or improve a translation

1. Open `messages/{code}.json`, for example `messages/bn.json` for Bengali.
2. Change the text on the right side of the `:`. Never change the key on the left.
3. Run `pnpm test` (or let CI run it on your pull request).

## Add a new text (developers)

1. Add the key to `messages/en.json` first, because English is the source of truth.
2. If it has a value, like a name or a number, add it as a function in
   `ui-text/build-ui-text.ts`.
3. Other languages show the English text until someone translates the key.

## Rules the test checks

| Rule | Example |
| --- | --- |
| Keep every `{placeholder}` exactly | `"Read {name} with AI"` → `"{name} AI দিয়ে পড়ুন"` |
| Plurals use your language's forms and always include `"other"` | Arabic: `zero`, `one`, `two`, `few`, `many`, `other` |
| Lists keep the same number of items | `mic.deniedSteps` has 3 steps |
| No new keys that `en.json` doesn't have | — |

Missing keys are allowed, and they fall back to English.

To see your language's plural forms:

```bash
node -e "console.log(new Intl.PluralRules('ru').resolvedOptions().pluralCategories)"
```

## How it works

- The server reads only the visitor's language file and sends it to the
  browser. Nobody downloads all the languages.
- In code, Server Components use `await getServerUiText()` and Client
  Components use `useUiText()`. Both give the same `text.section.key` object.

## Translation status

Every language except English started as an AI draft, so all of them need a
native speaker to review them. Lower-resource languages most likely need
fixes: Afar, Asante Twi, Bambara, Fula, Kirundi, Lingala, Maguindanao and
Mooré. A pull request from a native speaker is the most valuable
contribution you can make.
