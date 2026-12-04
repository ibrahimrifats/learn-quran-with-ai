## 1. Database

- [x] 1.1 New migration `…_activity_and_feedback.sql`: `user_activity_days`, `feedback` (checks, RLS, rate trigger), update `touch_last_seen()`, admin stat functions/indexes. `make check` passes.

## 2. Admin dashboard

- [x] 2.1 Admin = Supabase `app_metadata.role = "admin"` (no env); `src/lib/admin/require-admin.ts` + tests (no role, other role, look-alike values, role in user_metadata, signed out).
- [x] 2.2 `AdminStatsReader` port + Supabase adapter (secret key, `server-only`) + `services.ts` line + adapter tests.
- [x] 2.3 `src/app/admin-dashboard/page.tsx`: stat cards, gender, countries, DAU/MAU, users table, keyset pagination (50). `noindex`. `make check` passes.

## 3. Feedback

- [x] 3.1 `src/lib/feedback/engagement.ts` + tests (2 checks, 5 days, 30-day reset, session guard, done flag).
- [x] 3.2 Feedback port/adapter + validation (1000 chars, email, rating-or-message rule) + tests.
- [x] 3.3 `FeedbackForm`, `FeedbackPopup` (lazy), footer + settings entry points, thank-you message; `en.json` keys first. `make check` passes.
- [x] 3.4 Hook `recordCheck()` into the finished take in `use-reader-session.ts`.
- [x] 3.5 Privacy policy text + `PRIVACY_POLICY_UPDATED`.

## 4. Tafseer card

- [x] 4.1 Extract `TafseerComingSoonCard` with grain-gradient SVG and the new button; light/dark/RTL check. `make check` passes.

## 5. Recitation start

- [x] 5.1 `src/lib/reader/visible-ayah.ts` + tests (top, middle, partially visible, header offset, nothing visible).
- [x] 5.2 Add `data-ayah-index` if missing, use in `useReaderSession.start` with priority tapped word > visible > first. `make check` passes.

## 6. Verify

- [x] 6.1 `make build`: surah route `○`/`◐`; first-load JS delta < 3 KB gzipped.
- [ ] 6.2 Manual: non-admin gets 404; admin sees data; feedback flow as guest and signed-in; mic at ayah 70.
- [ ] 6.3 ADR note if the admin/secret-key pattern is kept.
