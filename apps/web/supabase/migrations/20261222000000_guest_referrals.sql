-- Noor: a reader who has not signed in can own an invite code and use one.
-- Both belong to the app installation and move to the account at first sign-in.
-- Points still need an account: reinstalling the app earns nothing.
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).
--
--   guest_referral_codes   the code an installation owns
--   guest_referral_claims  the code an installation used, one ever
--   pending_referrals      a signed-in friend whose inviter is still a guest


-- ---------------------------------------------------------------------------
-- Tables. Only the mobile API (service role) touches them: an installation is
-- proved by its app token, which Postgres cannot check.
-- ---------------------------------------------------------------------------

create table public.guest_referral_codes (
  installation_id uuid primary key references public.app_installations (id) on delete cascade,
  code text not null unique check (code ~ '^[a-hj-km-np-z2-9]{8}$'),
  -- The account this code became, or points to when that account already had one.
  user_id uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index guest_referral_codes_user_idx on public.guest_referral_codes (user_id) where user_id is not null;

create table public.guest_referral_claims (
  installation_id uuid primary key references public.app_installations (id) on delete cascade,
  code text not null check (code ~ '^[a-hj-km-np-z2-9]{8}$'),
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  -- Kept after sign-in, so one installation can never be "invited" twice.
  settled_at timestamptz
);

create table public.pending_referrals (
  friend_id uuid primary key references auth.users (id) on delete cascade,
  inviter_installation_id uuid not null references public.guest_referral_codes (installation_id) on delete cascade,
  platform text not null check (platform in ('web', 'ios', 'android')),
  created_at timestamptz not null default now()
);

create index pending_referrals_inviter_idx on public.pending_referrals (inviter_installation_id);

alter table public.guest_referral_codes enable row level security;
alter table public.guest_referral_claims enable row level security;
alter table public.pending_referrals enable row level security;
revoke all on public.guest_referral_codes, public.guest_referral_claims, public.pending_referrals
  from public, anon, authenticated;
grant all on public.guest_referral_codes, public.guest_referral_claims, public.pending_referrals to service_role;


-- ---------------------------------------------------------------------------
-- Shared helpers (internal: no role may call them directly)
-- ---------------------------------------------------------------------------

-- Who a code belongs to. user_id is null while its owner is still a guest.
create function public.resolve_invite_code(p_code text)
returns table (user_id uuid, installation_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select c.user_id, null::uuid
  from public.referral_codes c
  where c.code = lower(btrim(coalesce(p_code, '')))
  union all
  select g.user_id, g.installation_id
  from public.guest_referral_codes g
  where g.code = lower(btrim(coalesce(p_code, '')))
    and not exists (select 1 from public.referral_codes c where c.code = g.code)
  limit 1;
$$;

revoke execute on function public.resolve_invite_code(text) from public, anon, authenticated;

-- A code nobody has, guest or account. 31^8 is about 8.5e11 codes.
create function public.new_invite_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  candidate text;
  random_bytes bytea;
  byte_at integer;
begin
  for attempt in 1..5 loop
    random_bytes := uuid_send(gen_random_uuid());
    candidate := '';
    -- Bytes 6 and 8 of a UUID carry fixed version bits; the others are random.
    foreach byte_at in array array[0, 1, 2, 3, 4, 5, 9, 10] loop
      candidate := candidate || substr(alphabet, (get_byte(random_bytes, byte_at) % 31) + 1, 1);
    end loop;
    if not exists (select 1 from public.resolve_invite_code(candidate)) then
      return candidate;
    end if;
  end loop;
  raise exception 'could not create an invite code' using errcode = 'P0001';
end;
$$;

revoke execute on function public.new_invite_code() from public, anon, authenticated;

-- Joins a reader to an inviter. The caller holds the referral lock and has
-- already checked the age of the reader's account.
create function public.join_inviter(p_friend uuid, p_inviter uuid, p_platform text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_friend = p_inviter then
    return 'own_code';
  end if;
  if exists (select 1 from public.referrals where referred_id = p_friend) then
    return 'already';
  end if;
  -- The inviter must not already be somewhere below this reader.
  if exists (
    with recursive ancestors (user_id) as (
      select r.referrer_id from public.referrals r where r.referred_id = p_inviter
      union
      select r.referrer_id from public.referrals r join ancestors a on r.referred_id = a.user_id
    )
    select 1 from ancestors where user_id = p_friend
  ) then
    return 'invalid';
  end if;

  insert into public.referrals (referred_id, referrer_id, platform) values (p_friend, p_inviter, p_platform);
  return 'claimed';
end;
$$;

revoke execute on function public.join_inviter(uuid, uuid, text) from public, anon, authenticated;

-- A signed-in reader uses a code. When the inviter is still a guest the join
-- waits in pending_referrals; for the reader that is already "claimed".
create function public.use_invite_code(p_friend uuid, p_code text, p_platform text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner record;
  account_created timestamptz;
begin
  -- One lock for every claim, so two at once cannot build a cycle.
  perform pg_advisory_xact_lock(7669727482656676);

  if exists (select 1 from public.referrals where referred_id = p_friend)
    or exists (select 1 from public.pending_referrals where friend_id = p_friend) then
    return 'already';
  end if;

  select * into owner from public.resolve_invite_code(p_code);
  if not found then
    return 'invalid';
  end if;
  if owner.user_id = p_friend then
    return 'own_code';
  end if;

  -- Only new accounts: an existing reader cannot be "invited" for points.
  select created_at into account_created from auth.users where id = p_friend;
  if account_created is null or account_created < now() - interval '7 days' then
    return 'too_late';
  end if;

  if owner.user_id is not null then
    return public.join_inviter(p_friend, owner.user_id, p_platform);
  end if;

  insert into public.pending_referrals (friend_id, inviter_installation_id, platform)
  values (p_friend, owner.installation_id, p_platform);
  return 'claimed';
end;
$$;

revoke execute on function public.use_invite_code(uuid, text, text) from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- Existing functions, now aware of guest codes. Same names, arguments and
-- answers, so the web and shipped apps keep working.
-- ---------------------------------------------------------------------------

create or replace function public.get_or_create_invite_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  own_code text;
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select code into own_code from public.referral_codes where user_id = current_user_id;
  if own_code is null then
    insert into public.referral_codes (user_id, code) values (current_user_id, public.new_invite_code())
    on conflict (user_id) do nothing;
    -- Read back: another tab may have created it first.
    select code into own_code from public.referral_codes where user_id = current_user_id;
  end if;
  return jsonb_build_object('code', own_code);
end;
$$;

create or replace function public.claim_invite(p_code text, p_platform text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_platform is null or p_platform not in ('web', 'ios', 'android') then
    raise exception 'invalid platform' using errcode = '22023';
  end if;
  return jsonb_build_object('status', public.use_invite_code(current_user_id, p_code, p_platform));
end;
$$;

create or replace function public.get_invite(p_code text)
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
    from public.resolve_invite_code(p_code) c
    left join public.profiles p on p.id = c.user_id
  ), jsonb_build_object('valid', false));
$$;

-- Clicks and installs are counted per account, so a guest's are not.
create or replace function public.record_invite_click(p_code text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid;
  clean_platform text := case when p_platform in ('web', 'ios', 'android') then p_platform else 'other' end;
begin
  select user_id into owner_id from public.resolve_invite_code(p_code);
  if owner_id is null then
    return;
  end if;

  insert into public.referral_link_daily (referrer_id, day, platform, clicks)
  values (owner_id, (now() at time zone 'utc')::date, clean_platform, 1)
  on conflict (referrer_id, day, platform) do update set clicks = public.referral_link_daily.clicks + 1;
end;
$$;

create or replace function public.record_invite_install(p_code text, p_install_id uuid)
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
  select user_id into owner_id from public.resolve_invite_code(p_code);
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


-- ---------------------------------------------------------------------------
-- Guest functions, for the mobile API only
-- ---------------------------------------------------------------------------

create function public.get_or_create_guest_invite_code(p_installation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  own_code text;
begin
  select code into own_code from public.guest_referral_codes where installation_id = p_installation_id;
  if own_code is null then
    insert into public.guest_referral_codes (installation_id, code)
    values (p_installation_id, public.new_invite_code())
    on conflict (installation_id) do nothing;
    select code into own_code from public.guest_referral_codes where installation_id = p_installation_id;
  end if;
  return jsonb_build_object('code', own_code);
end;
$$;

revoke execute on function public.get_or_create_guest_invite_code(uuid) from public, anon, authenticated;
grant execute on function public.get_or_create_guest_invite_code(uuid) to service_role;

-- Status values: pending, already, invalid, own_code.
create function public.claim_guest_invite(p_installation_id uuid, p_code text, p_platform text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner record;
begin
  if exists (select 1 from public.guest_referral_claims where installation_id = p_installation_id) then
    return jsonb_build_object('status', 'already');
  end if;

  select * into owner from public.resolve_invite_code(p_code);
  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;
  if owner.installation_id = p_installation_id
    or exists (
      select 1 from public.guest_referral_codes g
      where g.installation_id = p_installation_id and g.user_id = owner.user_id
    ) then
    return jsonb_build_object('status', 'own_code');
  end if;

  insert into public.guest_referral_claims (installation_id, code, platform)
  values (p_installation_id, lower(btrim(p_code)), p_platform)
  on conflict (installation_id) do nothing;
  return jsonb_build_object('status', case when found then 'pending' else 'already' end);
end;
$$;

revoke execute on function public.claim_guest_invite(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_guest_invite(uuid, text, text) to service_role;

-- Called right after sign-in. Safe to repeat: a second call changes nothing.
-- Returns the account's one code, and what happened to the code the guest
-- had used (null when there was none, or it was settled before).
create function public.merge_guest_referral(p_installation_id uuid, p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  guest public.guest_referral_codes%rowtype;
  claim public.guest_referral_claims%rowtype;
  waiting record;
  claim_status text;
  account_code text;
begin
  perform pg_advisory_xact_lock(7669727482656676);

  -- 1. The guest's code. Only the first account on this phone inherits it.
  select * into guest from public.guest_referral_codes where installation_id = p_installation_id for update;
  if found and guest.user_id is null then
    insert into public.referral_codes (user_id, code) values (p_user_id, guest.code)
    on conflict (user_id) do nothing;
    update public.guest_referral_codes set user_id = p_user_id where installation_id = p_installation_id;

    -- 2. Friends who signed in while this inviter was still a guest.
    for waiting in
      delete from public.pending_referrals where inviter_installation_id = p_installation_id
      returning friend_id, platform
    loop
      perform public.join_inviter(waiting.friend_id, p_user_id, waiting.platform);
    end loop;
  end if;

  -- 3. The code this guest used.
  select * into claim from public.guest_referral_claims
  where installation_id = p_installation_id and settled_at is null for update;
  if found then
    claim_status := public.use_invite_code(p_user_id, claim.code, claim.platform);
    update public.guest_referral_claims set settled_at = now() where installation_id = p_installation_id;
  end if;

  select code into account_code from public.referral_codes where user_id = p_user_id;
  return jsonb_build_object('code', account_code, 'claim', claim_status);
end;
$$;

revoke execute on function public.merge_guest_referral(uuid, uuid) from public, anon, authenticated;
grant execute on function public.merge_guest_referral(uuid, uuid) to service_role;
