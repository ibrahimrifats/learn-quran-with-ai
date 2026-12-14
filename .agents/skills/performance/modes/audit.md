---
name: perf-scale-audit
description: Use when auditing or improving Noor's speed, Core Web Vitals, caching, bundle size or readiness for lakhs to millions of users, or before a release.
---

# Performance and scale audit

Measure first, then fix, and report before and after numbers. Don't edit during the audit. Write the plan as an OpenSpec change and wait for approval.

## Targets

- On a low-end Android over slow 4G: **LCP < 2.5 s, INP < 200 ms, CLS < 0.1**.
- **Surah pages are static.** `pnpm build` shows `○` for prerendered surahs and `◐` for the rest. Never `ƒ`.
- Only the visitor's language is sent to the browser.

## Checklist

1. **Caching.** Surah pages read no cookies, headers or search params on the server (`INVARIANTS.md`). Server data reads use `"use cache"`. `/quran/*` sends long `Cache-Control` headers (`next.config.ts`).
2. **Per-user display.** Reader settings stay CSS-driven (`data-reader-*` on `<html>`, set before paint). A non-default translation is one CDN fetch (`use-translated-surah.ts`).
3. **Payload.** Check what is sent to client components from server pages (props become part of the page's data). Trim to the fields used, as the surah sidebar does.
4. **Bundle.** Client components only where needed. Code-split heavy features (the dictionary, the AI assistant) with dynamic `import()`.
5. **Assets.** Fonts through `next/font`. Lazy media. Recitation audio streams; it's never preloaded.
6. **Database.** No query on the reading path. Indexes for every filter. User writes are throttled, like last seen.
7. **Offline.** The service worker caches pages. Every deploy gets a new `NEXT_PUBLIC_BUILD_ID`, which clears page caches but never the AI model.

## Known causes (check these first)

From the December 2026 audit (`docs/performance/2026-12-05-core-web-vitals.md`):

- **Font swap.** A Latin webfont with `display: swap` re-paints headlines late, which hurts LCP and CLS. Use `display: "optional"`. If `/ar` is fast and `/` slow, suspect fonts.
- **Preloads.** Preload only what paints first (the Quran font, the hero poster). Count the preloads in the built HTML.
- **Heavy SDKs on every page.** Sentry and Supabase load through dynamic `import()` (`lib/monitoring/browser-sentry.ts`, `lib/supabase/browser.ts`). Keep it that way.
- **Skeletons.** A `loading.tsx` must use the same shell and columns as its page, or the page jumps when it arrives.
- **Taps.** Show a pending state on the same frame, before slow work such as navigation or cache writes.
- **Production-only code** (`NODE_ENV === "production"`) never runs in tests or dev. Keep it in small tested helpers, and reproduce bugs on a production build (`pnpm build && pnpm start`) with Playwright.
- **Browser functions** are always called on `window`, never stored alone (`lib/offline/idle-task.ts`).

From the 6 December follow-up (`docs/performance/2026-12-06-core-web-vitals.md`):

- **React preloads images by itself.** Any `<img>` that isn't `loading="lazy"` or `fetchPriority="low"` gets a preload. Small icons above the fold should use `fetchPriority="low"`.
- **Commas in a preload's `media`.** The preload goes out as an HTTP `Link` header, where a comma splits it. Use one media query, with no commas.
- **Phone-sized LCP images.** Serve a ~640 px file under 641 px, with a matching `media` preload.
- **No SDK client for a page view.** Read a local note first (`noor-model-on-device`), and warm the AI model only on intent.
- **Client-only sections** (`dynamic(..., { ssr: false })`) need a `loading` skeleton of the same size.

## Tools

- Install the recommended skills (`make agent-skills`): `web-quality-audit`, `core-web-vitals`, `seo`, `accessibility`, and `web-perf`.
- The Chrome DevTools MCP plugin (`lighthouse_audit`) gives lab data. PageSpeed Insights and Search Console give field data from real users.
- Load-test with k6 against a production build (`pnpm build && pnpm start`). Report p95 and p99 latency and the breaking point.
