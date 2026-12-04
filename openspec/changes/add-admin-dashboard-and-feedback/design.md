## Context

Auth is a browser Supabase session (ADR 0005); cookies are readable on the
server via `createSessionSupabase()`. `profiles` has gender, country,
`last_seen_at`. Data access goes through ports (INVARIANT 9).

## Decisions

### 1. Admin gate (server, fail-closed)
`src/lib/admin/require-admin.ts`: get the user with `supabase.auth.getUser()`
(validates the JWT with Supabase, never `getSession()`), require
`user.app_metadata.role === "admin"`. app_metadata is writable only with the
secret key or SQL (granted as in `supabase/README.md`), so the role cannot be
claimed by signing up with the admin's email, as an email comparison could
if the Email provider were on. Fail → `notFound()`.
Page uses `export const dynamic`-style dynamic rendering (it reads cookies);
`robots: noindex`, excluded from sitemap. Not under `[locale]` so the
static surah routes are untouched.
Admin queries live behind an `AdminStatsReader` port with a Supabase adapter
using the secret key (`getAdminSupabase()`, `import "server-only"`), wired in
`services.ts`. The key is only reachable after `requireAdmin()` succeeded in
the same request.

### 2. Stats queries (cheap at scale)
- Total sign-ins: `profiles` count (estimated count is fine).
- Gender / country: SQL `group by` in a view/RPC returning ≤ ~250 rows.
- DAU: `count(*) from user_activity_days where day = current_date`;
  7-day series with one grouped query. MAU: `count(distinct user_id)` over
  the last 30 days (index on `day`).
- Users table: keyset pagination on `(created_at desc, id)`, 50 rows, query
  param `?after=`. Next/Previous links, no offset scans, no total-pages count.
  Columns: name, email, gender, country, first login, last seen.

### 3. Activity log
Migration `…_activity_and_feedback.sql` (new file, append-only):
`user_activity_days(user_id uuid references auth.users on delete cascade, day date, primary key(user_id, day))`, RLS on, **no policies** (only
`touch_last_seen()` as `security definer` and the secret key touch it).
`touch_last_seen()` gains `insert … on conflict do nothing` for today's UTC
day, executed at most once per 5 min per user as today. 1 row/user/day:
1M daily users = 1M rows/day; plan a 400-day retention job later (noted,
not built).
Guests are not counted (only signed-in users are measured; stated in the
policy).

### 4. Feedback data
`feedback(id, user_id null, email null, rating smallint null check 1..5,
message text null check length ≤ 1000, locale, page_path, created_at)` with
check `(rating is not null or message is not null)` and
`(user_id is not null or email is not null)`. RLS: insert for
`anon, authenticated` with `with check` re-validating the same rules and
`user_id = auth.uid()` or null; no select policy (admin reads with the
secret key). Abuse: honeypot field + DB trigger that rejects a second row from
the same email/user within 60 s. Email format validated client and with a
`check` regex. Insert goes through a feedback port/adapter, not from the
component.

### 5. Popup behaviour (local storage only)
`src/lib/feedback/engagement.ts`, pure and tested, state in
`localStorage["noor.feedback.v1"]`:
`{ checks: number, days: string[], windowStart: string, doneAt?: string }`.
- `recordCheck()` on each **finished** recitation take that judged ≥ 1 word.
- `recordVisit(today)` on app open: add the local date if new. If
  `today - windowStart > 30 days` **or** the window has ended with < 5 days,
  reset to `days=[today], windowStart=today` (your "day 1 again" rule,
  evaluated against a rolling 30-day window from the first counted day).
- Eligible when `checks >= 2 && days.length >= 5 && !doneAt`.
- Session guard: `sessionStorage["noor.feedback.shown"]`; closing sets it, so it
  does not come back until a new session. Submitting sets `doneAt`
  permanently (never auto-prompts again). Closing never sets `doneAt`.
- Logged-in user who already submitted: `doneAt` stays; popup never shows
  again, the footer/settings entry stays available. (Server flag not needed:
  local-only as requested. Limitation: a new browser can prompt once more.)
- Shows only on idle after the take ends (no interruption while listening),
  bottom-end corner on ≥ `sm`, bottom-centred on mobile, fixed position (no
  CLS), focus not stolen, `role="dialog"` non-modal, Esc closes.
- Thank-you state: "Jazakallahu khairan" (localised key) then auto-close.

### 6. Permanent entry point
Footer link "Feedback" and a row in the reader settings sheet open the same
`FeedbackForm` in a sheet (`components/ui/sheet.tsx`). "Rank in browser":
sort-order/aria is not meant; interpreted as *make it easy to find*, see
Open questions.

### 7. Tafseer card
New `TafseerComingSoonCard` extracted from `other-language-tafseer.tsx`
(file stays < 200 lines). Background: inline SVG (three blurred circles with
`feGaussianBlur`, one `feTurbulence` + `feColorMatrix` grain overlay at ~12%
opacity), colours from CSS tokens so dark mode works, `aria-hidden`, no
image request. Button: existing `gradient` variant, larger, glow, `ArrowRight`
that flips under RTL (`rtl:rotate-180`).

### 8. Start from the visible ayah
`src/lib/reader/visible-ayah.ts`:
`firstVisibleAyahIndex(rects: {top,bottom}[], viewportTop, viewportBottom, headerOffset)`
returns the first ayah whose box covers ≥ 40% of the visible band below the
sticky header, else the first one below the band, else 0. Pure and tested;
the hook collects rects from `[data-ayah-index]` nodes **once on mic press**
(read-only, O(n) over ≤ 286 ayat, ~0.1 ms). Priority: tapped word > visible
ayah > ayah 1. The engine already supports `startAt` and slices
`ayahNumbers.slice(startAt.ayahIndex)`, so the expected text is shorter (a
latency win, not a loss). Mock engine unchanged.
The 160 ms figure is the model's chunk cadence; nothing here runs inside
that loop.

## Risks
- (Superseded: the admin is now a Supabase role, not an `ADMIN_EMAIL` env.)
  Former note on `ADMIN_EMAIL` leakage: server-only, never logged, never in client bundle
  (guard test greps the client build for the value is not possible; instead a
  unit test asserts the module imports `server-only`).
- Secret key misuse: only imported by `admin` adapter.
- Local-storage cleared = counters reset (accepted).

## Open questions (need your answer before apply)
1. "i wanna it rank in browser": did you mean (a) make the feedback entry
   easy to find in the UI, or (b) SEO ranking? Plan assumes (a).
2. DAU/MAU counts **signed-in users only**. Guests are not tracked (privacy).
   OK?
3. Should closing the popup count as "dismissed for 30 days", or only for
   the session as written? Plan: session only.
4. Feedback emails: store them (needed to reply). Plan: stored, shown only
   in the admin dashboard. OK?
