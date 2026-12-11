-- Noor: onboarding and dashboard sync for signed-in readers, and invite links
-- with points. One API for web, iOS and Android (docs/api/mobile-contract.md §9).
--
-- Design (openspec/changes/add-account-sync-and-referral-rewards/design.md):
--  - Clients send STATE ("day D: these ayat, this many seconds"), never deltas.
--    The server merges with OR (ayat) and greatest() (seconds), so retries and
--    two devices converge and nothing is counted twice.
--  - One writer per row: a reader's sync writes only that reader's rows. An
--    inviter's points are summed from `referrals` on read, so a popular
--    inviter's row is never a lock hotspot.
--  - Facts are stored, points are computed (rates in one place below).
--
-- Append-only: earlier migrations are never edited (INVARIANT 11).


-- ---------------------------------------------------------------------------
-- Rates and the ayah index
-- ---------------------------------------------------------------------------

create function public.points_per_ayah() returns integer language sql immutable as $$ select 10 $$;
create function public.points_per_join() returns integer language sql immutable as $$ select 100 $$;
-- Distinct ayat a reader can be rewarded for in one local day.
create function public.max_rewarded_ayat_per_day() returns integer language sql immutable as $$ select 1000 $$;

-- Global ayah index 0..6235 (1:1 -> 0, 2:255 -> 261, 114:6 -> 6235), the same
-- number the apps compute from surahs.json. Hard-coded so it works before the
-- surahs table is filled; the Quran's ayah counts never change.
create function public.ayah_index(p_surah integer, p_ayah integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (array[0,7,293,493,669,789,954,1160,1235,1364,1473,1596,1707,1750,1802,1901,2029,2140,2250,2348,
    2483,2595,2673,2791,2855,2932,3159,3252,3340,3409,3469,3503,3533,3606,3660,3705,3788,3970,4058,4133,
    4218,4272,4325,4414,4473,4510,4545,4583,4612,4630,4675,4735,4784,4846,4901,4979,5075,5104,5126,5150,
    5163,5177,5188,5199,5217,5229,5241,5271,5323,5375,5419,5447,5475,5495,5551,5591,5622,5672,5712,5758,
    5800,5829,5848,5884,5909,5931,5948,5967,5993,6023,6043,6058,6079,6090,6098,6106,6125,6130,6138,6146,
    6157,6168,6176,6179,6188,6193,6197,6204,6207,6213,6216,6221,6225,6230])[p_surah] + p_ayah - 1
  where p_surah between 1 and 114 and p_ayah >= 1;
$$;


-- ---------------------------------------------------------------------------
-- Onboarding answers. First name and greeting are never stored: they stay on
-- the device, as the onboarding screen promises. Country stays in profiles.
-- ---------------------------------------------------------------------------

create table public.user_onboarding (
  user_id uuid primary key references auth.users (id) on delete cascade,
  goals text[] not null default '{}'
    check (goals <@ array['daily', 'meaning', 'recite', 'memorize', 'khatm']::text[] and cardinality(goals) <= 5),
  arabic_level text check (arabic_level in ('starting', 'slow', 'fluent', 'hafiz')),
  daily_minutes smallint check (daily_minutes between 1 and 240),
  ui_language text check (ui_language ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'),
  arabic_script text check (arabic_script in ('uthmani', 'indopak')),
  completed_at timestamptz,
  -- When the reader last changed an answer on their device: newest wins.
  client_updated_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.user_onboarding enable row level security;

create policy "Users can read their own onboarding"
  on public.user_onboarding for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can insert their own onboarding"
  on public.user_onboarding for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own onboarding"
  on public.user_onboarding for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own onboarding"
  on public.user_onboarding for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.user_onboarding to authenticated;

-- Last write wins across devices. A late, older write is skipped (return
-- null), and a device clock in the future cannot pin its answers forever.
create function public.user_onboarding_last_write_wins()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.client_updated_at := least(new.client_updated_at, now());
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.client_updated_at < old.client_updated_at then
    return null;
  end if;
  return new;
end;
$$;

create trigger user_onboarding_last_write_wins
  before insert or update on public.user_onboarding
  for each row execute function public.user_onboarding_last_write_wins();


-- ---------------------------------------------------------------------------
-- Dashboard: one row per reader per LOCAL day, plus lifetime totals.
-- ---------------------------------------------------------------------------

create table public.reading_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  read_sec integer not null default 0 check (read_sec between 0 and 86400),
  practice_sec integer not null default 0 check (practice_sec between 0 and 86400),
  -- Distinct ayat seen that day, as the device counted them.
  ayat smallint not null default 0 check (ayat between 0 and 6236),
  -- Distinct ayat the server verified and rewarded (capped per day).
  rewarded_ayat smallint not null default 0 check (rewarded_ayat between 0 and 1000),
  -- Which ayat (bit i = global ayah index i). 780 bytes, kept only while the
  -- day can still be synced (2 days), then set to null: ~40 bytes a day remain.
  ayat_bits bit(6236),
  primary key (user_id, day)
);

alter table public.reading_days enable row level security;

create policy "Users can read their own reading days"
  on public.reading_days for select to authenticated
  using (user_id = (select auth.uid()));

-- No insert/update grant: writes only through sync_reading(), which validates.
grant select on public.reading_days to authenticated;

create table public.user_stats (
  user_id uuid primary key references auth.users (id) on delete cascade,
  read_sec_total bigint not null default 0,
  practice_sec_total bigint not null default 0,
  rewarded_ayat_total integer not null default 0,
  daily_goal_min smallint not null default 10 check (daily_goal_min in (5, 10, 15, 30)),
  last_sync_at timestamptz
);

alter table public.user_stats enable row level security;

create policy "Users can read their own stats"
  on public.user_stats for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.user_stats to authenticated;


-- ---------------------------------------------------------------------------
-- Invites
-- ---------------------------------------------------------------------------

-- 8 characters from 31 (no 0/o/1/l/i, easy to read aloud): ~8.5e11 codes.
create table public.referral_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[a-hj-km-np-z2-9]{8}$'),
  created_at timestamptz not null default now()
);

alter table public.referral_codes enable row level security;

create policy "Users can read their own invite code"
  on public.referral_codes for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.referral_codes to authenticated;

-- One row per invited reader. The primary key makes "one inviter, ever" a
-- database rule, not an app rule.
create table public.referrals (
  referred_id uuid primary key references auth.users (id) on delete cascade,
  referrer_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('web', 'ios', 'android')),
  joined_at timestamptz not null default now(),
  -- Ayat the invited reader was rewarded for after joining. Only that
  -- reader's sync writes it, so there is no contention on the inviter.
  rewarded_ayat integer not null default 0 check (rewarded_ayat >= 0),
  -- Set by an admin (secret key) for an abusive invite: its points stop counting.
  voided_at timestamptz,
  check (referred_id <> referrer_id)
);

create index referrals_referrer_idx on public.referrals (referrer_id, joined_at desc)
  where voided_at is null;

alter table public.referrals enable row level security;

create policy "Users can see who invited them"
  on public.referrals for select to authenticated
  using (referred_id = (select auth.uid()));

grant select on public.referrals to authenticated;

-- Link funnel per inviter, day and platform. Written only by the functions
-- below; no policies, so no client can read or write it directly.
create table public.referral_link_daily (
  referrer_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  platform text not null check (platform in ('web', 'ios', 'android', 'other')),
  clicks integer not null default 0 check (clicks >= 0),
  installs integer not null default 0 check (installs >= 0),
  primary key (referrer_id, day, platform)
);

alter table public.referral_link_daily enable row level security;

-- One row per Android install that came through a Play Store invite link, so
-- a repeated ping from the same install counts once.
create table public.referral_installs (
  install_id uuid primary key,
  referrer_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.referral_installs enable row level security;


-- ---------------------------------------------------------------------------
-- sync_reading: the only write path for dashboard data and ayah points.
-- ---------------------------------------------------------------------------

create function public.sync_reading(p_days jsonb, p_goal_min integer default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  -- Local days span UTC-12..UTC+14, so a real "today" is within a day of UTC.
  -- One more day back lets an offline device send yesterday after midnight.
  utc_today date := (now() at time zone 'utc')::date;
  last_sync timestamptz;
  entry jsonb;
  entry_day date;
  sent_read integer;
  sent_practice integer;
  sent_count integer;
  sent_bits bit(6236);
  ayah_value integer;
  existing public.reading_days%rowtype;
  merged bit(6236);
  merged_count integer;
  rewarded integer;
  reward_delta integer;
  total_reward_delta integer := 0;
  read_delta bigint := 0;
  practice_delta bigint := 0;
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if jsonb_typeof(p_days) is distinct from 'array' or jsonb_array_length(p_days) > 3 then
    raise exception 'p_days must be an array of at most 3 days' using errcode = '22023';
  end if;
  if p_goal_min is not null and p_goal_min not in (5, 10, 15, 30) then
    raise exception 'invalid goal' using errcode = '22023';
  end if;

  insert into public.user_stats (user_id) values (current_user_id) on conflict do nothing;

  -- Row lock: two devices syncing at once run one after the other, so the
  -- read-merge-write below never loses an update.
  select last_sync_at into last_sync from public.user_stats where user_id = current_user_id for update;

  -- Throttle. Nothing is lost: the next sync carries the same state again.
  if last_sync > now() - interval '20 seconds' then
    return jsonb_build_object('status', 'throttled', 'newlyRewarded', 0);
  end if;

  for entry in select value from jsonb_array_elements(p_days) loop
    entry_day := (entry ->> 'day')::date;
    if entry_day is null or entry_day < utc_today - 2 or entry_day > utc_today + 1 then
      continue;
    end if;

    sent_read := least(greatest(coalesce((entry ->> 'readSec')::integer, 0), 0), 86400);
    sent_practice := least(greatest(coalesce((entry ->> 'practiceSec')::integer, 0), 0), 86400);
    sent_count := least(greatest(coalesce((entry ->> 'ayatCount')::integer, 0), 0), 6236);

    sent_bits := null;
    if entry ? 'ayah' then
      if jsonb_typeof(entry -> 'ayah') <> 'array' or jsonb_array_length(entry -> 'ayah') > 6236 then
        raise exception 'ayah must be an array of indices' using errcode = '22023';
      end if;
      sent_bits := B'0'::bit(6236);
      for ayah_value in select (value)::integer from jsonb_array_elements_text(entry -> 'ayah') loop
        if ayah_value < 0 or ayah_value > 6235 then
          raise exception 'ayah index out of range' using errcode = '22023';
        end if;
        sent_bits := set_bit(sent_bits, ayah_value, 1);
      end loop;
    end if;

    select * into existing from public.reading_days where user_id = current_user_id and day = entry_day;

    if not found then
      merged := sent_bits;
      merged_count := coalesce(bit_count(merged), 0)::integer;
      rewarded := least(public.max_rewarded_ayat_per_day(), merged_count);
      insert into public.reading_days (user_id, day, read_sec, practice_sec, ayat, rewarded_ayat, ayat_bits)
      values (current_user_id, entry_day, sent_read, sent_practice, greatest(sent_count, merged_count), rewarded, merged);
      read_delta := read_delta + sent_read;
      practice_delta := practice_delta + sent_practice;
      reward_delta := rewarded;
    else
      merged := case
        when sent_bits is null then existing.ayat_bits
        when existing.ayat_bits is null then sent_bits
        else existing.ayat_bits | sent_bits
      end;
      merged_count := coalesce(bit_count(merged), 0)::integer;
      rewarded := greatest(existing.rewarded_ayat, least(public.max_rewarded_ayat_per_day(), merged_count));
      update public.reading_days
      set read_sec = greatest(existing.read_sec, sent_read),
          practice_sec = greatest(existing.practice_sec, sent_practice),
          ayat = greatest(existing.ayat, sent_count, merged_count),
          rewarded_ayat = rewarded,
          ayat_bits = merged
      where user_id = current_user_id and day = entry_day;
      read_delta := read_delta + greatest(sent_read - existing.read_sec, 0);
      practice_delta := practice_delta + greatest(sent_practice - existing.practice_sec, 0);
      reward_delta := rewarded - existing.rewarded_ayat;
    end if;

    total_reward_delta := total_reward_delta + reward_delta;
  end loop;

  update public.user_stats
  set read_sec_total = read_sec_total + read_delta,
      practice_sec_total = practice_sec_total + practice_delta,
      rewarded_ayat_total = rewarded_ayat_total + total_reward_delta,
      daily_goal_min = coalesce(p_goal_min, daily_goal_min),
      last_sync_at = now()
  where user_id = current_user_id;

  -- The inviter earns for the same ayat. One row, owned by this reader.
  if total_reward_delta > 0 then
    update public.referrals
    set rewarded_ayat = rewarded_ayat + total_reward_delta
    where referred_id = current_user_id and voided_at is null;
  end if;

  -- Days that can no longer be synced keep their counts but drop the bitset.
  update public.reading_days
  set ayat_bits = null
  where user_id = current_user_id and day < utc_today - 2 and ayat_bits is not null;

  return jsonb_build_object('status', 'ok', 'newlyRewarded', total_reward_delta);
end;
$$;

revoke execute on function public.sync_reading(jsonb, integer) from public, anon;
grant execute on function public.sync_reading(jsonb, integer) to authenticated;


-- ---------------------------------------------------------------------------
-- Reads for the dashboard
-- ---------------------------------------------------------------------------

-- Everything a dashboard needs, in one round trip (also restores a new device).
create function public.get_dashboard(p_days integer default 371)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  since date := (now() at time zone 'utc')::date - least(greatest(coalesce(p_days, 371), 1), 371);
  stats public.user_stats%rowtype;
  joined bigint;
  friends_ayat bigint;
  own_points bigint;
  invite_points bigint;
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select * into stats from public.user_stats where user_id = current_user_id;

  -- Index-only on referrals_referrer_idx: O(invited readers), zero cost per sync.
  select count(*), coalesce(sum(rewarded_ayat), 0) into joined, friends_ayat
  from public.referrals
  where referrer_id = current_user_id and voided_at is null;

  own_points := coalesce(stats.rewarded_ayat_total, 0)::bigint * public.points_per_ayah();
  invite_points := joined * public.points_per_join() + friends_ayat * public.points_per_ayah();

  return jsonb_build_object(
    'days', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', d.day, 'readSec', d.read_sec, 'practiceSec', d.practice_sec, 'ayat', d.ayat
      ) order by d.day)
      from public.reading_days d
      where d.user_id = current_user_id and d.day > since
    ), '[]'::jsonb),
    'totals', jsonb_build_object(
      'readSec', coalesce(stats.read_sec_total, 0),
      'practiceSec', coalesce(stats.practice_sec_total, 0),
      'rewardedAyat', coalesce(stats.rewarded_ayat_total, 0)
    ),
    'goalMin', coalesce(stats.daily_goal_min, 10),
    'points', jsonb_build_object('own', own_points, 'invites', invite_points, 'total', own_points + invite_points),
    'invite', jsonb_build_object(
      'code', (select code from public.referral_codes where user_id = current_user_id),
      'clicks', (select coalesce(sum(clicks), 0) from public.referral_link_daily where referrer_id = current_user_id),
      'installs', (select coalesce(sum(installs), 0) from public.referral_link_daily where referrer_id = current_user_id),
      'joined', joined,
      'friendsAyat', friends_ayat
    )
  );
end;
$$;

revoke execute on function public.get_dashboard(integer) from public, anon;
grant execute on function public.get_dashboard(integer) to authenticated;

-- The inviter's friends, newest first, 50 at most per page (keyset on joined_at).
-- First name only: the friend was told this when they used the code.
create function public.get_invited_friends(p_limit integer default 50, p_before timestamptz default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'firstName', nullif(split_part(btrim(coalesce(p.full_name, '')), ' ', 1), ''),
    'joinedAt', r.joined_at,
    'ayat', r.rewarded_ayat,
    'points', public.points_per_join() + r.rewarded_ayat::bigint * public.points_per_ayah()
  ) order by r.joined_at desc), '[]'::jsonb)
  from (
    select referred_id, joined_at, rewarded_ayat
    from public.referrals
    where referrer_id = (select auth.uid())
      and voided_at is null
      and (p_before is null or joined_at < p_before)
    order by joined_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 50)
  ) r
  left join public.profiles p on p.id = r.referred_id;
$$;

revoke execute on function public.get_invited_friends(integer, timestamptz) from public, anon;
grant execute on function public.get_invited_friends(integer, timestamptz) to authenticated;


-- ---------------------------------------------------------------------------
-- Invite codes and claims
-- ---------------------------------------------------------------------------

create function public.get_or_create_invite_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  existing_code text;
  candidate text;
  random_bytes bytea;
  attempt integer;
  i integer;
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select code into existing_code from public.referral_codes where user_id = current_user_id;
  if existing_code is not null then
    return jsonb_build_object('code', existing_code);
  end if;

  -- A clash is about 1 in 10^11 per try; 5 tries make failure practically impossible.
  for attempt in 1..5 loop
    random_bytes := uuid_send(gen_random_uuid());
    candidate := '';
    for i in 0..7 loop
      candidate := candidate || substr(alphabet, (get_byte(random_bytes, i) % 31) + 1, 1);
    end loop;

    begin
      insert into public.referral_codes (user_id, code) values (current_user_id, candidate);
      return jsonb_build_object('code', candidate);
    exception when unique_violation then
      -- Another tab created this user's code first: return that one.
      select code into existing_code from public.referral_codes where user_id = current_user_id;
      if existing_code is not null then
        return jsonb_build_object('code', existing_code);
      end if;
    end;
  end loop;

  raise exception 'could not create an invite code' using errcode = 'P0001';
end;
$$;

revoke execute on function public.get_or_create_invite_code() from public, anon;
grant execute on function public.get_or_create_invite_code() to authenticated;

-- Status values: claimed, already, invalid, own_code, too_late.
create function public.claim_invite(p_code text, p_platform text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  clean_code text := lower(btrim(coalesce(p_code, '')));
  owner_id uuid;
  account_created timestamptz;
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_platform not in ('web', 'ios', 'android') then
    raise exception 'invalid platform' using errcode = '22023';
  end if;

  if exists (select 1 from public.referrals where referred_id = current_user_id) then
    return jsonb_build_object('status', 'already');
  end if;

  if clean_code !~ '^[a-hj-km-np-z2-9]{8}$' then
    return jsonb_build_object('status', 'invalid');
  end if;

  select user_id into owner_id from public.referral_codes where code = clean_code;
  if owner_id is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  if owner_id = current_user_id then
    return jsonb_build_object('status', 'own_code');
  end if;

  -- Only new accounts: an existing reader cannot be "invited" for points.
  select created_at into account_created from auth.users where id = current_user_id;
  if account_created is null or account_created < now() - interval '7 days' then
    return jsonb_build_object('status', 'too_late');
  end if;

  insert into public.referrals (referred_id, referrer_id, platform)
  values (current_user_id, owner_id, p_platform)
  on conflict (referred_id) do nothing;

  if not found then
    return jsonb_build_object('status', 'already');
  end if;
  return jsonb_build_object('status', 'claimed');
end;
$$;

revoke execute on function public.claim_invite(text, text) from public, anon;
grant execute on function public.claim_invite(text, text) to authenticated;


-- ---------------------------------------------------------------------------
-- Anonymous link funnel. Callable with the publishable key, because the
-- visitor has no account yet. Clicks and installs are shown to the inviter
-- but earn NO points, so inflating them gains nothing.
-- ---------------------------------------------------------------------------

-- Shown on the invite page: whether the code exists and the inviter's first name.
create function public.get_invite(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object(
      'valid', true,
      'inviterFirstName', nullif(split_part(btrim(coalesce(p.full_name, '')), ' ', 1), '')
    )
    from public.referral_codes c
    left join public.profiles p on p.id = c.user_id
    where c.code = lower(btrim(coalesce(p_code, '')))
  ), jsonb_build_object('valid', false));
$$;

revoke execute on function public.get_invite(text) from public;
grant execute on function public.get_invite(text) to anon, authenticated;

create function public.record_invite_click(p_code text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
  clean_platform text := case when p_platform in ('web', 'ios', 'android') then p_platform else 'other' end;
begin
  select user_id into owner_id from public.referral_codes where code = lower(btrim(coalesce(p_code, '')));
  if owner_id is null then
    return;
  end if;

  insert into public.referral_link_daily (referrer_id, day, platform, clicks)
  values (owner_id, (now() at time zone 'utc')::date, clean_platform, 1)
  on conflict (referrer_id, day, platform) do update set clicks = public.referral_link_daily.clicks + 1;
end;
$$;

revoke execute on function public.record_invite_click(text, text) from public;
grant execute on function public.record_invite_click(text, text) to anon, authenticated;

-- Android only: the app reads the Play Install Referrer on first launch and
-- calls this once with a random id it keeps for that install.
create function public.record_invite_install(p_code text, p_install_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
begin
  if p_install_id is null then
    return;
  end if;
  select user_id into owner_id from public.referral_codes where code = lower(btrim(coalesce(p_code, '')));
  if owner_id is null then
    return;
  end if;

  insert into public.referral_installs (install_id, referrer_id)
  values (p_install_id, owner_id)
  on conflict (install_id) do nothing;

  if found then
    insert into public.referral_link_daily (referrer_id, day, platform, installs)
    values (owner_id, (now() at time zone 'utc')::date, 'android', 1)
    on conflict (referrer_id, day, platform) do update set installs = public.referral_link_daily.installs + 1;
  end if;
end;
$$;

revoke execute on function public.record_invite_install(text, uuid) from public;
grant execute on function public.record_invite_install(text, uuid) to anon, authenticated;


-- ---------------------------------------------------------------------------
-- Housekeeping: drop dashboard days older than 371 (the dashboard's year).
-- Lifetime totals live in user_stats, so nothing visible is lost.
-- ---------------------------------------------------------------------------

create function public.prune_reading_days()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.reading_days where day < (now() at time zone 'utc')::date - 371;
$$;

revoke execute on function public.prune_reading_days() from public, anon, authenticated;
grant execute on function public.prune_reading_days() to service_role;

-- Scheduled only where pg_cron is enabled (Supabase: Database → Extensions).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('prune-reading-days', '17 3 1 * *', 'select public.prune_reading_days()');
  end if;
end;
$$;
