# INVARIANTS.md

Hard rules. No change may break these, whoever or whatever writes the code.
If a task seems to require breaking one, stop and ask the maintainer.

## Content
1. **The Quran text and translations are never edited.** Arabic text and
   translations are shown exactly as published by their source (QuranEnc.com,
   quran.com), with attribution. Display-only cleanup, such as removing
   footnote markers or repeated verse numbers, happens in code, never in the
   source data.
2. **Only verified sources** for tafseer, translations and recitation, and
   only ones we may publish. Never generate religious content with AI.

## Users and privacy
3. **Free for everyone.** No ads, no paywall for reading or practice.
4. **Privacy by default.**
   - Recitation audio is analysed on the device and never sent to our servers.
   - Error reports (Sentry) contain no personal data: no user info, cookies,
     headers, bodies or OAuth codes.
   - Collect only what `apps/web/src/app/[locale]/privacy/page.tsx` describes,
     and update the policy in the same change as any new data.
5. **Secrets never reach git or the browser.**
   - Secret and service keys are never `NEXT_PUBLIC_`.
   - Every Supabase table has Row Level Security.

## Speed and scale
6. **Surah pages are the same HTML for everyone.**
   - `apps/web/src/app/[locale]/surah/[slug]/page.tsx` must not read cookies,
     headers or search params.
   - Per-reader display goes through CSS (`data-reader-*` on `<html>`) or a
     client fetch.
   - `pnpm build` must show the surah route as `○` or `◐`, never `ƒ`.
7. **Only the visitor's language is sent.** One `messages/{code}.json` per
   page. Never bundle all languages into client code.
8. **Reading works offline** after the first visit (service worker). A
   version bump clears page and code caches, but never the AI model or the
   reader's own downloads (`noor-data-*`: translations, tafseer, audio).

## Code
9. **Data goes through ports.** Pages and components never import Supabase,
   `fetch` or `fs` for app data. They use `services` (`src/data/services.ts`).
10. **UI text lives in `en.json` first.** No hard-coded user-facing strings.
    Layout uses logical CSS (`ms-`, `pe-`, `text-start`) so RTL works.
11. **Migrations are append-only.** Never edit a migration file that may have
    run; add a new one.
12. **No AI attribution** in commits, pull requests or files (AGENTS.md, Rule 2).
