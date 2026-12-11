## 1. Database

- [x] 1.1 Migration `20261211000000_account_sync_and_referrals.sql`: the tables, RLS, grants, `points_per_ayah()`/`points_per_join()`, `ayah_index()`, `user_onboarding` last-write-wins trigger.
- [x] 1.2 RPCs: `sync_reading`, `get_dashboard`, `get_invited_friends`, `get_or_create_invite_code`, `claim_invite`, and the anonymous `get_invite`, `record_invite_click`, `record_invite_install`.
- [x] 1.3 SQL tests (PGlite, in `pnpm test`) for these cases:
  - idempotent replay
  - two-device union
  - the 1,000 cap
  - the day window
  - own code, too late, already claimed
  - voided referral
  - RLS: another user's rows are invisible
- [x] 1.4 `pg_cron` job to prune `reading_days` older than 371 days.
- [x] 1.5 Update `apps/web/supabase/README.md`. `make check` passes.

## 2. Pure logic (web, shared test vectors)

- [x] 2.1 `src/lib/account/ayah-index.ts`, with tests for the vectors in design §2.
- [x] 2.2 `src/lib/account/reading-sync.ts`: build the sync payload, push rules and restore-merge from `ActivityLog`, covering today plus 2 days, with the ayah list for today only. Include tests.
- [x] 2.3 `src/lib/account/invite-code.ts`: format check, URL and Play referrer builders, pending code, with tests. `make check` passes.

## 3. Web adapters and routes

- [x] 3.1 Ports `AccountSyncPort` and `InvitePort`, one adapter (`supabase-account.ts`) wired in `client-services.ts` (browser composition root; `services.ts` is server-only), and adapter tests.
- [x] 3.2 `/[locale]/i/[code]` landing page. The install ping became the anon RPC `record_invite_install` (design §10).
- [x] 3.3 Sync hook: run on sign-in, every 5 min while active, and on `visibilitychange` hidden. Then claim the stored invite after the first sign-in.
- [x] 3.4 Dashboard: an "Invite friends" card (copy/share link, funnel, friends list, points), with the points breakdown. Logical CSS only. Add the `en.json` keys first, and check that RTL works.
- [x] 3.5 Privacy page text and `PRIVACY_POLICY_UPDATED`. `make check` passes.

## 4. Contract for the apps

- [x] 4.1 `docs/api/mobile-contract.md`: §6 updated, §9 "Sync and invites" and §10 "Media" added. The RPC shapes are pinned by fixtures and decoded by the web adapter in tests, instead of new JSON schemas. `openapi.yaml` is unchanged: no new route handlers.
- [x] 4.2 Fixtures: `sync-reading.request.json`, `dashboard.response.json`, `ayah-index-vectors.json`, plus a contract test.
- [ ] 4.3 **Blocked: needs the Apple Team ID and the Android cert SHA-256.** Associated Domains (`apple-app-site-association`) and `assetlinks.json` for `/i/*`. `make check` passes.

## 5. Verify

- [x] 5.1 `pnpm build` (2026-12-11): surah route `○`/`◐`, `/dashboard` `○`, `/i/[code]` `◐`; no new `ƒ` routes. The first-load JS delta was not measured: the Supabase code loads only after sign-in (`loadBrowserSupabase`).
- [ ] 5.2 `EXPLAIN ANALYZE` on `sync_reading` and `get_dashboard` with seeded data: 1M `reading_days` rows, and one inviter with 100k referrals.

## 6. Media for reels (item 4)

- [x] 6.1 `public/quran/media.json` (images with size, tone and use), its test and contract fixture, and contract §10 (the per-language media map).
