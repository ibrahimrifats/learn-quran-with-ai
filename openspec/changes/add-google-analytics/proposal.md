## Why

Microsoft Clarity shows *how* pages are used (heatmaps, replays), but it can't
answer the questions the team now has: how many readers there are, from which
countries and languages, which surahs they open, and where they come from
(search, social, direct). Google Analytics 4 answers those for free, and its
data links to Search Console for SEO (`add-seo-geo-foundation`).

The maintainer created the GA4 web stream "Quran AI" for
`https://www.learnquranwithai.org`, Measurement ID `G-NZ73908S9T` (public: it
is in every page's HTML, like the Clarity id).

GitHub issue: _to be created_ (link here). `gh` is not installed on the
machine that drafted this.

**Goal (measurable):**
- A production visit shows up in GA4 **Realtime** within a minute, including a
  `page_view` for a client-side navigation (home → surah).
- **No cost to first load:** the surah route still builds as `○`/`◐`
  (INVARIANT 6). First-load JS is unchanged, because the script loads at idle.
  Lighthouse mobile LCP and TBT on `/` and `/surah/abasa` stay within ±5% of
  the `speed-up-core-web-vitals` baseline.

## What changes

| Area | Change |
| --- | --- |
| Config | `GA_MEASUREMENT_ID` and `isGaEnabled` in `src/config/analytics.ts`, next to Clarity's. Production only. |
| Loader | `src/components/analytics/google-analytics-script.tsx`: `next/script` with `lazyOnload`, the same as Clarity. `gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false })`. |
| Layout | Rendered next to `<ClarityScript />` in `app/[locale]/layout.tsx`, client-side only. No server cookie, header or search-param read. |
| Privacy | `en.json → privacy`: GA4 is added to "How the site is used" and "Services we use". `PRIVACY_POLICY_UPDATED` is bumped (INVARIANT 4). Other languages fall back to English, as today. |
| Navigation | No code. GA4 Enhanced measurement ("page changes based on browser history events", on by default) counts App Router navigations. |

## Options considered (loading)

| Option | First load | Bundle / deps | Fits the codebase | Notes |
| --- | --- | --- | --- | --- |
| `@next/third-parties` `<GoogleAnalytics>` | script after hydration (`afterInteractive`); strategy can't be changed | +1 dependency | new pattern | Official and small, but it competes with reading at startup, which is the INP we just worked on |
| **Own `next/script`, `lazyOnload` (chosen)** | at browser idle; nothing in the critical path | no new dependency | mirrors `ClarityScript` | Visits that leave before idle (about 1–2 s) are not counted |
| Server-side Measurement Protocol | none in the browser | none | ✗ | Would need request data on the server, which breaks INVARIANT 6 and CDN caching. Rejected |

Shared costs of any GA option: gtag.js is about 100 KB+ of third-party JS
(loaded at idle here), ad blockers hide 25–40% of visitors, and offline
reading (service worker) isn't counted.

**COEP `credentialless`:** gtag.js is a no-cors script, and hits go out as
`sendBeacon`/no-cors requests. Both are allowed, sent without third-party
cookies. Clarity already works under the same header. Verified in the browser
in task 3.

## Consent

Decided by the maintainer (2026-12-06): **option A**, base setup only (no custom events).

GA4, like Clarity, sets cookies. Clarity shipped **without** a consent banner,
disclosed in the privacy policy.

| Option | Scope | Trade-off |
| --- | --- | --- |
| **A. No banner, as with Clarity (recommended for this change)** | small | Consistent with today. In the EU and UK, cookie-based analytics normally needs prior consent: a legal risk the maintainer accepts or not. This is not legal advice |
| B. Consent Mode v2 + banner, covering GA **and** Clarity | larger: UI, `en.json` keys, RTL, stored choice, both loaders gated | Compliant by default. GA sends cookieless pings until a visitor accepts. Adds a popup to a calm reading app |

Recommendation: A now, and B as its own change if the audience or the law
requires it. B should then cover both tools at once.

## Out of scope

- Custom events (for example `start_recitation`, `play_audio`,
  `change_translation`), unless the maintainer adds them to this change.
- Google Tag Manager (`GTM-PRR8SQSK`): it needs tags set up by hand in the GTM
  UI. Left unused.
- Linking Search Console and marking key events: GA dashboard settings, noted
  for the maintainer.
- A consent banner (option B), unless chosen.
