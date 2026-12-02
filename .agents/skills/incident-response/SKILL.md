---
name: incident-response
description: Use when fixing a bug, error, crash, broken page, failing test, outage or slow page in Noor (learn-quran-with-ai).
---

# Incident response (urgent work)

Work through these steps in order. Don't skip to the fix.

1. **Identify.** Reproduce the problem first. State the symptom, who is affected (which page, locale, browser, signed-in or not), and since when. Check `git log` for recent changes to the area.
2. **Find the cause.** Use evidence, not guesses: the browser console, the server log, Sentry issues (`sentry issue list learn-quran-with-ai/learn-quran-with-ai-web`), and `git log -p` / `git blame`. Write down the root cause in one sentence.
3. **Decide.** Roll back or fix forward. Choose the lowest-risk option and say why.
4. **Act.** Make the smallest safe fix. Add a regression test that fails before the fix and passes after (Vitest, `*.test.ts` next to the code). Run `make check` from the repo root.
5. **Review.** For anything users noticed, add a short blameless postmortem in `docs/postmortems/YYYY-MM-DD-<slug>.md` (what happened, cause, fix, how we prevent it). Prefer adding a test, lint rule or type over writing a note: the next agent should be *unable* to repeat the mistake.

## Footguns that cause real bugs here

- Surah pages must stay cacheable: never call `cookies()`, `headers()` or read `searchParams` in `apps/web/src/app/[locale]/surah/[slug]/page.tsx`. See `INVARIANTS.md`.
- Turbopack can serve stale CSS in dev. If a style change "doesn't apply", stop the dev server, delete `apps/web/.next/dev`, and restart.
- Reader settings live on `<html data-reader-*>` (CSS), not in server HTML. A "setting not applied" bug is usually a missing `reader-*` class or a selector in `globals.css`.
- Quran data falls back to English when a translation file is missing; "wrong language" usually means a missing file under `public/quran/translations/`.
