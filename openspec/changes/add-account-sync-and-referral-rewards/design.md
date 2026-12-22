# Design: account sync and referral rewards

Recommended options from the proposal: A1 (Supabase RPCs), B1 (bitset per
day), C1 (points derived from facts).

## 1. Principles

- **State, not deltas.** Clients send "what I know about day D". The
  server merges with `OR` (ayat) and `greatest()` (seconds). Merging is
  idempotent, commutative and associative, so retries, offline queues and
  two devices all converge. (This is a *state-based CRDT*.)
- **One writer per row.**
  - A reader's sync writes only their own `reading_days` and `user_stats` rows, plus their own `referrals` row (where they are the *invited* one).
  - An inviter's points are summed from many rows on read, never written into one shared row.
- **Facts are stored. Points are computed.**
  - `points = 10 × rewarded ayat + 100 × network joined invites + 10 × network rewarded ayat`.
  - Multi-level invite totals are computed on read via an internal recursive CTE (`public.referral_network_totals`, `UNION` to stop cycles, skipping voided branches); inviter rows are never mutated on sync.
  - People further down the chain are counts only (`networkJoined`, `networkAyat`) — never names or ids.
  - Rates live in one SQL function, `reward_rates()`.
  - Voiding a referral removes its points and the entire branch below it with no ledger fix-up.
- **The server never trusts the client** for identity, time or totals.
  - The user is always `auth.uid()`.
  - The day must be close to server time.
  - Ayah indices are range-checked.
  - The daily cap is applied in SQL.

## 2. Ayah index

Global index `g = offset[surah] + ayah - 1`, so `0 ≤ g < 6236`.
- `offset` comes from `surahs.json` `ayahCount` in order. Both apps already bundle this file.
- Test vectors (shipped as a fixture):
  - `1:1 → 0`
  - `1:7 → 6`
  - `2:1 → 7`
  - `2:255 → 261`
  - `114:6 → 6235`
- SQL helper `public.ayah_index(surah, ayah)` is used only by tests and admin.

## 3. Schema (one new migration)

```sql
-- Onboarding answers (no name, no greeting: they stay on the device).
create table public.user_onboarding (
  user_id uuid primary key references auth.users (id) on delete cascade,
  goals text[] not null default '{}'
    check (goals <@ array['daily','meaning','recite','memorize','khatm']),
  arabic_level text check (arabic_level in ('starting','slow','fluent','hafiz')),
  daily_minutes smallint check (daily_minutes between 1 and 240),
  ui_language text check (length(ui_language) between 2 and 12),
  arabic_script text check (arabic_script in ('uthmani','indopak')),
  completed_at timestamptz,
  client_updated_at timestamptz not null,   -- last-write-wins across devices
  updated_at timestamptz not null default now()
);
-- RLS: select/insert/update own row. Country stays in profiles.country_code.

-- Dashboard: one row per reader per local day.
create table public.reading_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  read_sec integer not null default 0 check (read_sec between 0 and 86400),
  practice_sec integer not null default 0 check (practice_sec between 0 and 86400),
  ayat smallint not null default 0 check (ayat between 0 and 6236),          -- distinct ayat seen
  rewarded_ayat smallint not null default 0 check (rewarded_ayat between 0 and 1000),
  ayat_bits bit(6236),          -- kept for today/yesterday only, then nulled
  primary key (user_id, day)
);
-- RLS: select own rows. No insert/update grant: writes only via sync_reading().

-- Lifetime aggregates, so pruning old days never loses totals or points.
create table public.user_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  read_sec_total bigint not null default 0,
  practice_sec_total bigint not null default 0,
  rewarded_ayat_total integer not null default 0,
  daily_goal_min smallint not null default 10 check (daily_goal_min in (5,10,15,30)),
  last_sync_at timestamptz
);
-- RLS: select own. Only daily_goal_min is updatable by the user (column grant).

-- One invite code per user, created on first request.
create table public.referral_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-hj-km-np-z2-9]{8}$'),  -- no 0/o/1/l/i
  created_at timestamptz not null default now()
);

-- One row per invited reader: the referred_id PK means one inviter, ever.
create table public.referrals (
  referred_id uuid primary key references auth.users (id) on delete cascade,
  referrer_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('web','ios','android')),
  joined_at timestamptz not null default now(),
  rewarded_ayat integer not null default 0,   -- written by the invited reader's sync
  voided_at timestamptz,                      -- admin only, removes the points
  check (referred_id <> referrer_id)
);
create index referrals_referrer_idx on public.referrals (referrer_id, joined_at desc)
  where voided_at is null;

-- Link funnel: clicks per day and platform (server-only writes).
create table public.referral_link_daily (
  referrer_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  platform text not null check (platform in ('web','ios','android','other')),
  clicks integer not null default 0,
  installs integer not null default 0,        -- Android Play Install Referrer only
  primary key (referrer_id, day, platform)
);

-- De-duplicates Android install pings (one per app install id).
create table public.referral_installs (
  install_id uuid primary key,
  referrer_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
```

Every table has RLS on. `referral_link_daily` and `referral_installs` have
no policies, so only the secret key (route handlers) can touch them.

## 4. API (RPCs for both apps and the web)

All functions are `security definer`, `set search_path = ''`, and
`grant execute ... to authenticated` only.

| RPC | In | Out | Rules |
| --- | --- | --- | --- |
| `sync_reading(p_days jsonb)` | `[{day, readSec, practiceSec, ayatCount, ayah?: int[]}]`, ≤ 3 days | `{status, newlyRewarded, points}` | `day` in `[utc_today-2, utc_today+1]`. `ayah` (≤ 1,000 per day, each `0..6235`) only for those days. Merge: `bits = bits OR new`, seconds `greatest()`, `rewarded = least(1000, bit_count(bits))`, `delta = rewarded − old`. Adds `delta` to `user_stats` and to the caller's own `referrals` row if one exists. Nulls `ayat_bits` older than 2 days. If the last sync was < 20 s ago it returns `throttled` and writes nothing. Nothing is lost, because the next call carries the same state. |
| `get_dashboard(p_days int default 371)` | | `{days:[{day, readSec, practiceSec, ayat}], totals, goalMin, points:{own, invites, total}, invite:{code, clicks, installs, joined, friendsAyat, networkJoined, networkAyat}}` | One round trip restores a new device. `joined`/`friendsAyat` stay direct friends only; `networkJoined`/`networkAyat` sum the full non-voided chain below the reader. |
| `get_invited_friends(p_limit int, p_before timestamptz)` | | `[{firstName, joinedAt, ayat, points}]` | Keyset pages of ≤ 50. Direct friends only, first name only. |
| `get_or_create_invite_code()` | | `{code, url}` | Idempotent. Retries on a unique clash. |
| `claim_invite(p_code text, p_platform text)` | | `{status: claimed\|already\|invalid\|own_code\|too_late}` | The caller's account must be ≤ 7 days old, must have no referral yet, must not own the code, and must not be an ancestor of the code owner (serialized via `pg_advisory_xact_lock`). Idempotent. |
| `user_onboarding` table | upsert own row | | Last write wins on `client_updated_at`. A trigger rejects older writes. |

The inviter's points use `sum()` over `referrals` (index-only scan), and
`count(*) × 100` for joined invites. That costs O(invited readers) per
dashboard open and **zero** per sync.

### Route handlers (secret key, server only)

| Route | Purpose | Abuse limits |
| --- | --- | --- |
| `GET /[locale]/i/[code]` | The landing page. It counts a click, detects the platform from the User-Agent, and shows the store and web buttons (the Play link carries `&referrer=code%3D…`). On the web it sets the cookie `noor_invite` (30 days, `HttpOnly`, `SameSite=Lax`). | Bots are skipped by User-Agent. A cookie stops repeat counts for 24 h. An invalid code still renders the page and counts nothing. |
| `POST /api/referrals/install` | `{code, installId}`, sent by Android on first launch after reading the Play Install Referrer. | A unique `install_id`. In-memory IP rate limit of 10 a minute. The body is validated with `zod`. |

## 5. Attribution flow per platform

| Platform | Link opened | Code reaches the app | Claimed |
| --- | --- | --- | --- |
| Web | `/i/{code}`, cookie set | The cookie is read once after the first sign-in | `claim_invite(code,'web')`, then the cookie is cleared |
| Android | Play Store `referrer=code=…` | The Play Install Referrer API, on first launch. It also pings `/api/referrals/install`. | At the first sign-in |
| iOS, app installed | Universal Link `/i/{code}` opens the app | Read from the link | At the first sign-in |
| iOS, not installed | The landing page shows the code and a "Copy" button, then goes to the App Store | Onboarding asks "Have an invite code?" with a **Paste** button (iOS shows its own paste prompt) | At the first sign-in |

No fingerprinting and no IP matching (INVARIANT 4).

## 6. Abuse model

| Attack | Defence |
| --- | --- |
| A modified app reports 6,236 ayat every day | A cap of 1,000 rewarded a day; the day window is ±2 days; and there is no backfill, because past days carry counts only. |
| Replaying the same sync | OR and `greatest()` merges, so a replay gives zero delta. |
| Self-invite with a second Google account | The code owner can't claim it. Only new accounts (≤ 7 days old) can claim. Each referral is capped by the same daily rule. Admins can void a referral (`voided_at`), which removes its points. |
| Inflating link clicks | Clicks are shown to the inviter but **earn nothing**. |
| A user editing their own totals | No update grant on stats tables; writes happen only in RPCs. |

## 7. Data size and load (1M DAU)

- `reading_days`: about 40 B per closed day. The 780 B bitset lives ≤ 2
  days. Peak bitset storage is about 1.6 GB, and closed days add about
  40 MB a day. Days older than 371 are pruned monthly (`pg_cron`).
- Writes: ≤ 12 syncs an hour per active reader. Each one is one upsert per
  sent day, one `user_stats` update, and at most one `referrals` update. All
  of them are primary-key lookups.
- Reads: `get_dashboard` reads ≤ 371 PK-range rows, plus one indexed
  aggregate.

## 8. Privacy page and consent

New items under "With an account":
- onboarding answers (no name or greeting)
- reading minutes and ayat per day
- the invite code
- who invited you

The claim screen says: "{inviter} will see your first name and how many
ayat you read." Deleting the account removes every row (`on delete cascade`).

## 9. Open questions (defaults used unless the maintainer says otherwise)

1. **Invited friend leaves (account deleted):** their points disappear from
   the inviter's total. That is derived data, and the simplest honest choice.
2. **Inviter sees the friend's first name:** yes, with the notice above. The
   alternative is "Friend 1, Friend 2…".
3. **Name of the unit:** "points". Never "hasanat" or "reward from Allah".
   The wording must not sound like a religious ruling (AGENTS.md).

## 10. Changes made while building (2026-12-11)

- **No route handlers.** The `/api` guard (`lib/security/api-guard.ts`) refuses writes without our
  `Origin`, which native apps never send. Click and install counting became `security definer` RPCs
  callable with the publishable key (`record_invite_click`, `record_invite_install`), plus `get_invite`
  for the inviter's name. No secret key, no guard exception. They earn nothing, so inflating them gains nothing.
- **Web keeps the arrival code in localStorage** (`noor.invite.v1`, 30 days), not a cookie: the invite
  page stays a static shell and the server never reads per-visitor state.
- **The daily goal** travels in `sync_reading(p_days, p_goal_min)`; `user_stats` has no client update grant.
- **`get_or_create_invite_code()` returns `{code}` only**: the database doesn't know the domain; clients
  build `{api.baseUrl}/i/{code}`.
- **Universal Links / App Links** (`apple-app-site-association`, `assetlinks.json`) are not added: they need
  the Apple Team ID and the Android signing-certificate SHA-256, which are not in this repo.
- **Media for reels** (maintainer's item 4): audio, translations, word glosses and tafseer were already in
  the contract; `public/quran/media.json` now lists the card and reel images (contract §10).
- **SQL tests** run on PGlite (Postgres 17 in WASM) inside `pnpm test`, not pgTAP: no Docker needed.
