## Why

Four related gaps, bundled because three of them share one database
migration and one privacy-policy update:

1. **No way to see who uses Noor.** `profiles` already holds gender and
   country, but only the user can read their row. `last_seen_at` is
   overwritten on each visit, so it cannot answer "how many people were
   active on 12 November?" (DAU) or MAU.
2. **No feedback channel.** Readers cannot tell us what is wrong or good.
3. **The "tafseer coming soon" card looks flat.** It is a dashed grey box
   (`other-language-tafseer.tsx`) at the exact moment we ask the reader to
   switch to another language.
4. **The recitation checker always starts at ayah 1 of the page** unless the
   reader taps a word. Readers who scroll to ayah 70 and press the mic get
   judged against ayah 1 and see "wrong" everywhere.

GitHub issue: _to be created on approval_ (link here).

**Goal (measurable):**

- `/admin-dashboard` returns 404 to everyone except users with the
  Supabase `app_metadata.role = "admin"`, and renders one page of 50 users in < 300 ms p95 at
  100,000 users (indexed keyset query, no `count(*)` scan per page).
- The feedback popup never shows before 2 completed checks **and** 5 distinct
  visit days inside a 30-day window, shows at most once per browser session,
  and adds < 3 KB gzipped to the first-load JS of the surah route (it is
  lazy-loaded, `next/dynamic`).
- Pressing the mic with ayah N in view judges against ayah N in 100% of
  tests for the pure "first visible ayah" function, and adds no extra work
  to the 160 ms model loop (the lookup runs once, on press).
- Surah route stays `○`/`◐` (INVARIANT 6).

Out of scope: charts/exports, editing users, email replies to feedback,
admin roles beyond one email, a server-side recitation model.

## What Changes

- **Admin dashboard** `/admin-dashboard` (outside `[locale]`, English only,
  `noindex`, not in sitemap). Server component reads the signed-in session,
  checks `app_metadata.role === "admin"` (set with SQL; users cannot edit
  app_metadata). Anyone else gets `notFound()`, so the page's existence is
  not revealed. Data is read with the secret key, only after that check.
  Shows: total sign-ins, gender split (male / female / other / not provided),
  top countries (+ not provided), DAU (today, 7-day sparkline), MAU
  (last 30 days), and a users table paginated 50 per page.
- **Activity log**: new table `user_activity_days (user_id, day)` with one
  row per user per UTC day, written by the existing `touch_last_seen()`
  function. This is what makes DAU/MAU possible.
- **Feedback**: new table `feedback`; popup component; permanent entry points
  (footer link + settings sheet) that open the same form. Logged-in users
  see stars + comment; guests also give an email. Details in the spec.
- **Tafseer card redesign**: generated grain-gradient SVG background
  (own composition: emerald→sky blurred blobs + SVG `feTurbulence` grain,
  no copied artwork), icon chip, clearer copy, larger primary button with
  glow and an arrow. Light and dark variants.
- **Recitation start position**: pure function `firstVisibleAyahIndex()`
  using `getBoundingClientRect` on ayah elements; `useReaderSession.start`
  uses it as the default start when the reader has not picked a word.
- **Privacy policy** updated in the same change (INVARIANT 4): activity days,
  feedback and optional email, admin access.
- No new env: the admin is a role in Supabase (`supabase/README.md`, "Make yourself admin").

## Options considered

| | A. Secret-key server reads behind an email check (recommended) | B. RLS policy `email = admin` in SQL | C. Third-party analytics (Plausible/PostHog) |
| --- | --- | --- | --- |
| Admin email stays out of git/DB | yes (env only) | no, the email is written in a migration | yes |
| Per-user table (gender, country) | yes | yes | no, anonymous only |
| Extra cost / JS | none | none | monthly fee, +script on every page |
| Risk | secret key must stay server-only (it is) | policy edits need a migration to rotate the admin | privacy-policy change, cookies |

Recommend **A**. For the feedback trigger: **local storage only** (as you
asked): no server round-trip, nothing to scale. For "visible ayah": A.
bounding-rect scan on press (recommended, O(visible-ish ayat), once);
B. `IntersectionObserver` always running (continuous cost, more code);
C. scroll-position maths from cached heights (breaks with font-size changes).

## Impact

Touches: `supabase/migrations` (new file), `src/lib/admin`, `src/app/admin-dashboard`,
`src/components/feedback`, `src/components/tafseer/other-language-tafseer.tsx`,
`src/components/reader/hooks/use-reader-session.ts`, `en.json`, privacy page text,
footer, `.env.example`. No change to Quran text or the surah route's server
output.
