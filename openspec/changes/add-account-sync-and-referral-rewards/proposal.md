## Why

The iOS and Android apps (and the web) need one shared backend for three
things that are device-only today:

1. **Onboarding answers**, so a reader who signs in on a new phone is not
   asked again and gets the same suggestions.
2. **Dashboard data** (minutes, ayat, streak). The web dashboard
   (`add-local-progress-dashboard`) is deliberately local-only. It now also
   syncs to the database **for signed-in readers**, and the device copy
   stays the source for offline use.
3. **Invite links with rewards.** A reader shares one link (web, App Store
   and Play Store). The inviter sees clicks, installs, sign-ups and how many
   ayat their invited friends read, and earns points for them.

GitHub issue: _to be created on approval_ (link here).

### Maintainer decisions (2026-12-11)

| Question | Decision |
| --- | --- |
| Who earns per-ayah points | **Both.** The reader earns 10 per ayah they read. If someone invited them, the inviter also earns 10 for that ayah. |
| What earns the inviter 100 | **First sign-in through the link.** A new account (created ≤ 7 days ago) claims the invite. This works the same on iOS, Android and web. Clicks are counted separately, and so are Android installs (Play Install Referrer). |
| Abuse limit | **Each distinct ayah rewards at most once per reader per local day, up to 1,000 a day.** The server checks every ayah reference. |
| Onboarding sync | **Everything except first name and greeting.** Those stay on the device, as the iOS onboarding already promises. |

### Maintainer addition (2026-12-11, at approval)

4. **Media for the apps' verse cards and reels**: images, audio, tafseer and translations by language.
   Audio, translations, word glosses and tafseer were already served (contract §2–§4). This change
   adds `media.json` for the images, and a one-page map of all of it in contract §10.

### Goals (measurable)

1. **One write path, idempotent.** The apps send *state* (today's ayat and
   seconds), never *deltas*, so retries and two devices never double-count.
   Test: sending the same sync 10 times awards points once.
2. **Cheap at scale.** At most 1 sync write per reader every 5 minutes
   (plus one when the app goes to the background).
   - `sync_reading` p95 < 30 ms in the database.
   - Stored data ≤ 60 bytes per reader-day after the day closes (target 1M DAU ≈ 60 MB a day).
3. **No hot rows.** A popular inviter with 100k invited readers causes no
   lock contention. Invited readers never write to the inviter's row.
4. **Privacy kept.**
   - Every table has RLS. No secret key is in an app.
   - Name and greeting are never uploaded.
   - The privacy page lists the new data in the same change (INVARIANTS #4, #5).
   - Surah pages stay static (INVARIANT 6).
5. **Same API for iOS and Android**, documented in `docs/api/mobile-contract.md`
   §6 and `openapi.yaml`, with fixtures both apps decode in tests.

### Out of scope

- Redeeming points for anything. Points are a counter only, never sold or
  bought (INVARIANT 3).
- Leaderboards.
- Push notifications.
- Syncing bookmarks or settings.
- The native UI (built in each app repo against this contract).

## Options

### A. Where the API lives

1. **Supabase RPCs plus RLS, with two small route handlers (recommended).**
   - The apps already use `supabase-swift` / `supabase-kt` for `profiles`,
     `ramadan_plans` and `feedback`.
   - Writes go through `security definer` functions that validate
     everything. No extra hop through the Oracle server.
   - Route handlers are used only where the secret key is needed: counting
     link clicks and Android installs from anonymous visitors.
2. Every call goes through Next.js route handlers in front of the DB.
   - One place to validate.
   - But it adds a hop and makes the Oracle box a bottleneck for millions of
     sync calls. It also duplicates the auth that Supabase already does.
3. Supabase Edge Functions. They behave like option 2 but on another
   runtime, which means one more thing to deploy and monitor.

### B. How "distinct ayah per day" is stored

1. **A 6,236-bit set per reader-day, merged with OR (recommended).**
   - It is 780 bytes, and only today's and yesterday's sets are kept. Older
     ones are cleared, which leaves about 40 bytes of counts per day.
   - OR is idempotent and order-free, so retries and two devices merge
     correctly. `bit_count` gives the new-ayah delta in O(1).
2. One row per (reader, ayah, day). This is simple, but it means 50 rows per
   reader per day: 50M rows a day at 1M DAU.
3. A JSON array of refs. It needs a de-duplicating merge in SQL, and it is
   larger and slower than a bitset.

### C. How point totals are kept

1. **Derived from facts, with one aggregate row per reader (recommended).**
   - The reader's own points come from `user_stats`, which only that reader
     writes.
   - Points from invites come from `referrals` rows, each written only by the
     invited reader, and are summed on read (index on `referrer_id`).
   - There are no hot rows, and voiding a fraudulent referral removes its
     points.
2. Keep one balance per user and add every credit to it. Reads are fast,
   but a popular inviter's row becomes a lock hotspot, and corrections need
   a ledger.
3. A full append-only ledger. It is the most auditable option, but it means
   many rows per sync, which is too much for this budget.

## Impact

- **New migration:** `apps/web/supabase/migrations/20261211000000_account_sync_and_referrals.sql`.
- **New route handlers:** the `/i/[code]` landing page (dynamic, not a surah
  route) and `POST /api/referrals/install`.
- **Web:**
  - ports and adapters for sync and referrals
  - an "Invite friends" card on `/dashboard`
  - sync hook calls
  - privacy page, `en.json` keys
- **Contract:** `mobile-contract.md` §6 and §9 (new), `openapi.yaml`, JSON
  schemas, and fixtures for the RPC results.
- **Each app repo:** a separate change that consumes the contract.
  - Android reads the Play Install Referrer.
  - iOS takes the code from a Universal Link, or from a "Have an invite
    code?" field with a Paste button.
