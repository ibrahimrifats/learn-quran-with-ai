# Supabase setup

Noor runs without Supabase. Contributors can clone and run `pnpm dev` with no
keys: Quran data then comes from `public/quran`, and the login button says
sign-in isn't set up. Follow these steps to turn on the database, the CDN
and Google login.

## 1. Create the project

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Copy these into `apps/web/.env.local`. Never put them in
   `.env.development`, which is committed.
   - From **Project Settings → Data API**: the project URL, as
     `NEXT_PUBLIC_SUPABASE_URL`.
   - From **Project Settings → API Keys**: the publishable key, as
     `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - From the same page: the secret key, as `SUPABASE_SECRET_KEY`. Scripts
     only.

## 2. Create the tables

Open **SQL Editor** and run the files in [`migrations/`](migrations/) in
order. Each one runs once, and a migration that has already run is never
edited.

1. `20261201000000_init.sql`: the Quran tables, `profiles` (all with Row
   Level Security), a trigger that saves each new Google user, and the
   public Storage bucket `quran`.
2. `20261202000000_profile_details.sql`: optional gender and country, first
   login, last seen (written at most every 5 minutes), and syncing name and
   email from Google on each sign-in.
3. `20261203000000_tafseer.sql`: tafseer sources and entries, public read.
4. `20261204000000_tafseer_description.sql`: an optional description per
   tafseer source, shown under its text.
5. `20261205000000_activity_and_feedback.sql`, `20261208000000_ramadan_plans.sql`
   and `20261208010000_feedback_v2.sql`: active days, feedback, Ramadan plans.
6. `20261211000000_account_sync_and_referrals.sql`: onboarding answers, My
   dashboard sync (`sync_reading`, `get_dashboard`) and invite links with
   points. The API is in `docs/api/mobile-contract.md` §9. To prune days
   older than a year each month, turn on **pg_cron** (Database → Extensions)
   *before* running this file. It schedules itself only when pg_cron exists.

The migrations are tested against a real Postgres (PGlite, in `pnpm test`):
see `supabase/tests/`. A new migration with logic gets a test there.

### What is stored about a user

| Field | Source |
| --- | --- |
| Name, email, photo | Google, refreshed on every sign-in; users can't edit them |
| Gender, country | Optional; asked once in a small card, either answer can be skipped |
| First login | Set by the database on the first sign-in |
| Last seen | Set by the database, at most once every 5 minutes |
| Onboarding answers | From the apps, except first name and greeting (never sent) |
| Reading per day, points | `sync_reading`: minutes, ayat counts; ayah ids for 2 days only |
| Invite code, who invited whom | `get_or_create_invite_code`, `claim_invite` |

Users can only read their own row. Through the API they can only change
gender and country, and the database rejects any other value.

## 3. Upload the data

```bash
pnpm data:translations                                 # downloads QuranEnc's current translations
pnpm data:surah-names                                  # surah names (already committed)
pnpm data:sync                                         # tables + ~8,900 files to Storage
```

Then set `NEXT_PUBLIC_QURAN_DATA_BASE_URL` in `.env.local` to the URL the script prints:

```
https://<project>.supabase.co/storage/v1/object/public/quran
```

Run `pnpm data:sync --db-only` when only the tables changed, for example
after editing a translation in `src/i18n/messages`.

### Tafseer

Tafseer lives only in the database (`tafseer_sources`, `tafseer_entries`).
To load one from a SQLite export (table `tafsir`, one HTML row per ayah):

```bash
pnpm data:tafseer <file.db> --id bn_abu_bakr_zakaria --lang bn \
  --name "Tafsir Abu Bakar Zakaria (Al-Qur'an al-Karim: Bangla Translation with Brief Tafsir)" \
  --description "A Bengali Quran translation and commentary by …" [--dry-run]
```

Rerunning it is safe: it upserts the same rows. Loaded so far:
`bn_abu_bakr_zakaria` (Bangla, all 6,236 ayat).

## 4. Turn on Google login

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   create an **OAuth client ID** of type *Web application*.
   - **Authorized JavaScript origins**: `http://localhost:3000` and your site URL.
   - **Authorized redirect URI**: `https://<project>.supabase.co/auth/v1/callback`
2. In Supabase, go to **Authentication → Sign In / Providers → Google**,
   enable it, and paste the Client ID and Client secret.
3. In **Authentication → URL Configuration**:
   - **Site URL**: your production URL.
   - **Redirect URLs**: `http://localhost:3000/api/auth/callback` and
     `https://<your-site>/api/auth/callback`.

Users sign in with one click and no password. Their name, email and photo
are saved in `public.profiles`.

4. In **Authentication → Sign In / Providers → Email**, turn **off** the
   Email provider. Noor signs in only with Google, which is a separate
   provider and keeps working. Leaving Email on lets anyone create
   password accounts through the public API.

## 5. Make yourself admin

`/admin-dashboard` opens only for a user whose `app_metadata` has
`"role": "admin"`. Users can edit their own `user_metadata` but never
`app_metadata`, so nobody can give themselves the role. No env variable is
involved.

1. Sign in to the site once with Google, so your user exists.
2. In **SQL Editor**, run (with your own email):

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'
   where email = 'you@example.com'
     and raw_app_meta_data ->> 'provider' = 'google';

   -- Check: exactly one row, with role = admin.
   select id, email, raw_app_meta_data ->> 'role' as role
   from auth.users
   where raw_app_meta_data ->> 'role' = 'admin';
   ```

3. Reload the site: the account menu shows **Dashboard**. The server checks
   the role with Supabase on every request, so no sign-out is needed.

To take the role away:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data - 'role'
where email = 'you@example.com';
```

## How the site uses Supabase

| Data | Source | Why |
| --- | --- | --- |
| Surah index | `surahs` table | Read once, then cached on the server |
| Translations, Arabic text, surah names | Storage bucket via CDN | Small per-surah files, fastest for SSR |
| Interface text | `src/i18n/messages` built into the site | No network call; also mirrored to `ui_messages` for other apps |
| Login session | Cookies, read in the browser | Pages stay cached and fast for everyone |
| Users | `auth.users` and `public.profiles` | Created by the trigger on first login |
