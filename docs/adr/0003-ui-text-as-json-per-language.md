# 0003: Interface text as one JSON file per language

- Status: accepted
- Date: 2026-12-02

## Context
56 interface languages, translated by volunteers who aren't developers. Pages must stay small on slow phones.

## Decision
- `src/i18n/messages/{code}.json`, with `en.json` as the source of truth. Placeholders use `{name}`, and plurals use CLDR categories through `Intl.PluralRules`.
- The server sends only the visitor's language. Missing keys fall back to English.
- A test checks every file's keys, placeholders, lists and plural forms.
- Supabase `ui_messages` is a mirror for other clients, not the source.

## Consequences
- Translators edit plain JSON, and tools like Weblate or Crowdin work directly.
- Mistakes fail in CI, not in production.
- There's no network request for labels.

## Alternatives considered
- Labels in the database: editable without a deploy, but adds a query to every page and bypasses review and tests.
- TypeScript files per language: type-safe, but can't be sent from server to browser, and are harder for translators.
