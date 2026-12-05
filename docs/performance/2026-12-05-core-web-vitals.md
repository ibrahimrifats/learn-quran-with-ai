# From a slow site to a fast app: Core Web Vitals, 5 December 2026

A short record of how Noor went from about 40–63 to 93 for performance, and
what we learned. It is written to be reused: the "Playbook" at the end works
for any future speed problem.

- **Branch and commit:** `ai-generated-code`, `414b110`
- **Site:** https://learnquranwithai.org

## Words used here

- **LCP** (Largest Contentful Paint): how long until the main content shows. Target: 2.5 s or less.
- **CLS** (Cumulative Layout Shift): how much the page jumps while loading. Target: 0.1 or less.
- **INP** (Interaction to Next Paint): how long until the screen reacts to a tap. Target: 200 ms or less.
- **Field data** is measured from real visitors. **Lab data** (Lighthouse) is one test run on one simulated phone.

## 1. Where we started

Field data from 12 page views:

| Page | Score | LCP | INP | CLS |
| --- | --- | --- | --- | --- |
| `/` (home) | 46 | 4.3 s | 620 ms | 0.27 |
| `/surah/al-fatihah` | 63 | 4.3 s | 620 ms | 0.27 |
| `/settings` | 41 | 4.3 s | 400 ms | 0.27 |
| `/learn` | 40 | 4.3 s | 400 ms | 0.27 |
| `/ar` (Arabic home) | **87** | **0.43 s** | 210 ms | **0** |

**The key clue:** `/` and `/ar` run the same code, yet `/ar` was fast. Finding out why was the first question.

**Reported at the same time:**
- Changing the language often showed "Something went wrong". A refresh made it go away.
- Tapping an ayah opened tafseer, which readers didn't want.
- The statistics sheet popped in with no animation.
- Statistics changed while the learner was still reciting.

## 2. Rules we worked under

These are the project's own rules, from `AGENTS.md`, `CLAUDE.md` and `INVARIANTS.md`.

- **Plan before big changes,** and wait for the developer's approval. A new feature goes through OpenSpec first.
- **Change only what was asked.** Ask instead of guessing.
- **"Done" means passing `make check`** (lint, types, tests).
- **Code style:**
  - files of 200–600 lines
  - clear names
  - comments only when they explain *why*
- **No secrets in git.** `.env` and lock files stay out of commits.
- **Commit only when asked,** with no AI listed as an author.
- **Surah pages stay cacheable:** the server never reads cookies or query strings, so one URL is one HTML page for everyone.
- **Quran Lab rules:**
  - Every recitation judgement uses the documented engine. Never a text diff, a threshold written in code, an LLM judge, or wording that sounds like a religious ruling.
  - Before touching the SDK, check its latest version.

## 3. How we found the causes

1. **Searched in parallel.** Three read-only agents each took one question: reader code, speed causes, and SDK output.
2. **Compared `/` with `/ar`.** Both are the same prerendered page (`/` is rewritten to `/en`). So routing was not the cause.
3. **Measured the build.** From `.next/static`:
   - 6 font files (about 380 KB) were preloaded on every page.
   - Sentry (about 374 KB) and Supabase (about 261 KB) loaded on every page.
4. **Reproduced the crash before fixing it.** Playwright on the live site:
   - Bengali → English crashed every time, with `TypeError: Illegal invocation`.
   - We downloaded the minified script that threw and read the code at the error position. That pointed to the exact source file.
5. **Dropped an unproven guess.** We first suspected the service worker of serving old pages. Reading `sw.js` showed its page cache is tied to each build, so we dropped that idea. No fix without proof.
6. **Checked Sentry's advice against the code.** Of 35 open issues, most named variables that exist in today's code. Those errors came from builds made mid-edit. We did not add the "missing imports" Sentry suggested.

## 4. Root causes

| Problem | Cause |
| --- | --- |
| Slow LCP and jumps on English pages | Inter font with `display: swap`. The headline painted in a fallback font, then re-painted when Inter arrived. Arabic text has no Inter glyphs, which is why `/ar` was fast. |
| Wasted downloads on every page | Four Amiri font files preloaded everywhere, while the real Quran font (Amiri Quran) was not preloaded |
| Heavy home image | Hero poster was a 514 KB JPG, found late by the browser |
| Heavy first load | Sentry and Supabase code loaded before the page became interactive |
| Big jump on surah pages | The loading skeleton sat outside the app shell, so navigation and the 268 px sidebar popped in when the page arrived |
| Crash on language change | `offline-pack-starter.tsx` stored `window.cancelIdleCallback` in an object and called it as `obj.cancel(id)`. Browser built-in functions called with the wrong `this` throw "Illegal invocation". The code ran only in production builds, so tests and local dev never hit it. |

## 5. Decisions

**Done:**
- **Inter stays,** with `display: "optional"`: used only if it arrives in the first ~100 ms, never swapped in later.
- **Preload only the Quran font.** Amiri Quran is preloaded and Amiri isn't, so 3 files are preloaded instead of 6.
- **Load Sentry when the page is idle.** Errors that happen before then are held and sent once it loads. Sentry's option to strip its tracing code only works with webpack, not Turbopack, so loading it later was the only option.
- **Load Supabase on first use,** with one shared login listener for the whole app.
- **Tafseer opens only from its button.** In flow view the ayah number is the button.
- **Statistics:**
  - locked during a take
  - shown when it ends
  - kept until Start over
  - a new mic tap continues and adds to them

  The developer chose this behaviour from the options offered.

**Not done, on purpose:**
- **Reading `?mode=ai` on the server.** It would make surah pages dynamic and break caching for every visitor.
- **Reserving header space for the login/avatar button.** The gain is tiny, and it leaves an empty gap for signed-in users.
- **Warming the AI model only in AI mode.** Warming it in every mode is a documented choice: readers often switch to Read with AI next. *(Changed on 6 December: it now warms only on intent. See `2026-12-06-core-web-vitals.md`.)*

**Waiting for approval:** the word-tap popup and the move to Quran Lab's documented engine. The current judge breaks the SDK rules, and the replacement is a feature, so it needs an OpenSpec proposal first.

## 6. What changed

| Area | Change | Files |
| --- | --- | --- |
| LCP | Inter `optional`, Amiri not preloaded, Amiri Quran preloaded | `app/fonts.ts` |
| LCP | Poster resized to 1280 px WebP, 108 KB (was 514 KB), preloaded at high priority | `public/quran-hero-poster.webp`, `home/hero-section.tsx`, `public/sw.js` |
| LCP / INP | Sentry loads at idle; earlier errors are buffered and sent | `lib/monitoring/browser-sentry.ts`, `instrumentation-client.ts`, `app/global-error.tsx` |
| LCP / INP | Supabase loads on first use; one shared session store | `lib/supabase/browser.ts`, `auth/use-auth-user.ts`, plus six callers |
| CLS | Surah loading skeleton uses the real reader layout | `app/[locale]/surah/[slug]/loading.tsx` |
| INP | Language list shows a spinner the moment you tap | `components/language-options.tsx` |
| INP | Settings text sheet and statistics sheet code load ahead of need or on first open | `settings/settings-list.tsx`, `reader/reader-screen.tsx` |
| Bug | Idle tasks always call browser functions on `window`, with a test that fails the way Chrome does | `lib/offline/idle-task.ts`, `idle-task.test.ts`, `offline/offline-pack-starter.tsx` |
| UX | Sheets slide in and out, with no motion under reduced-motion settings | `ui/sheet.tsx`, `app/globals.css` |
| UX | Tafseer only from its button; statistics locked during a take | `reader/ayah-item.tsx`, `hooks/use-reader-session.ts`, `reader/mic-dock.tsx`, `session-report/session-report.tsx` |

## 7. Results

- **Tests:** lint, types and 245 tests pass, and the production build succeeds.
- **Crash fix:** on a production build, 6 language switches in a row, no crash.
- **Lighthouse after deploy:**

  | Performance | Accessibility | Best Practices | SEO |
  | --- | --- | --- | --- |
  | **93** | **100** | **100** | **100** |

- **Caveat:** Lighthouse is one lab run. The starting numbers were field data from only 12 visits. Re-check field data after a few weeks of real traffic.

## 8. Still to do

- [ ] OpenSpec proposal for the Quran Lab engine and the word popup.
- [ ] In Sentry, mark the old "undefined variable" and "Illegal invocation" issues Resolved. Read the stack traces of WEB-Q (`.map` of undefined) and WEB-13 (stack overflow).
- [ ] Optional:
  - turn 114 Supabase queries in `/api/offline/[locale]` into one (cached for days, so low priority)
  - put a CDN in front of the server
  - split the 2.3 MB `al-baqarah` page
- [ ] Hook tests for the reader session. This needs jsdom and Testing Library, which require the developer's OK.

## Playbook: reuse this next time

1. **Look for a pair:** two pages, or two languages, on the same code with different scores. The difference points at the cause.
2. **Measure before changing:** what is preloaded, and how big each script chunk is.
3. **Check fonts first** when LCP and CLS are both bad on text-heavy pages.
4. **Preload the one thing that is the LCP** (the hero image or the main font). Don't preload what the page doesn't show first.
5. **Load SDKs later** (monitoring, auth, analytics) with dynamic `import()`, but don't lose early errors.
6. **Make loading screens match the real page's layout,** or they cause layout shift.
7. **Give taps instant feedback** (a pending state) before slow work.
8. **Reproduce a bug before fixing it,** ideally on the real site, then add a test that fails the same way.
9. **Never store browser functions on their own.** Write `(id) => window.cancelIdleCallback(id)`, not `cancel: window.cancelIdleCallback`.
10. **Put code that runs only in production builds into small, testable helpers.**
11. **Check what tools suggest** (Sentry, AI autofix) against the current code before acting.
12. **Keep pages cacheable.** Never trade caching for millions of visitors for a small first-paint gain.
