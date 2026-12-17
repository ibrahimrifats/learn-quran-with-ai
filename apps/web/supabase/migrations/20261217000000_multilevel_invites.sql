-- Multi-level referral rewards: an inviter earns 100 points per joined person
-- and 10 points per rewarded ayah across every level below them, computed on
-- read from public.referrals without mutating any inviter's row.

-- ---------------------------------------------------------------------------
-- Internal network aggregation (never callable directly by clients)
-- ---------------------------------------------------------------------------

create or replace function public.referral_network_totals(p_user uuid)
returns table (people bigint, ayat bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with recursive net (user_id) as (
    select r.referred_id
    from public.referrals r
    where r.referrer_id = p_user
      and r.voided_at is null
      and r.referred_id <> p_user
    union
    select r.referred_id
    from public.referrals r
    join net n on r.referrer_id = n.user_id
    where r.voided_at is null
      and r.referred_id <> p_user
  )
  select
    count(n.user_id)::bigint as people,
    coalesce(sum(r.rewarded_ayat), 0)::bigint as ayat
  from net n
  join public.referrals r on r.referred_id = n.user_id
  where r.voided_at is null;
$$;

revoke execute on function public.referral_network_totals(uuid) from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- Dashboard: direct counts stay unchanged; add network counts and compute
-- invite points across the full non-voided subtree.
-- ---------------------------------------------------------------------------

create or replace function public.get_dashboard(p_days integer default 371)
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
  network_joined bigint;
  network_ayat bigint;
  own_points bigint;
  invite_points bigint;
begin
  if current_user_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select * into stats from public.user_stats where user_id = current_user_id;

  -- Direct friends only (unchanged meaning for joined and friendsAyat).
  select count(*), coalesce(sum(rewarded_ayat), 0) into joined, friends_ayat
  from public.referrals
  where referrer_id = current_user_id and voided_at is null;

  select people, ayat into network_joined, network_ayat
  from public.referral_network_totals(current_user_id);

  own_points := coalesce(stats.rewarded_ayat_total, 0)::bigint * public.points_per_ayah();
  invite_points := network_joined * public.points_per_join() + network_ayat * public.points_per_ayah();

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
      'friendsAyat', friends_ayat,
      'networkJoined', network_joined,
      'networkAyat', network_ayat
    )
  );
end;
$$;

revoke execute on function public.get_dashboard(integer) from public, anon;
grant execute on function public.get_dashboard(integer) to authenticated;


-- ---------------------------------------------------------------------------
-- claim_invite: serialize with a fixed transaction advisory lock and reject
-- cycles by walking up from the code owner before inserting.
-- ---------------------------------------------------------------------------

create or replace function public.claim_invite(p_code text, p_platform text)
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

  -- Serialize claims so concurrent claims cannot create a referral cycle.
  perform pg_advisory_xact_lock(7669727482656676);

  if exists (select 1 from public.referrals where referred_id = current_user_id) then
    return jsonb_build_object('status', 'already');
  end if;

  if exists (
    with recursive ancestors (user_id) as (
      select r.referrer_id
      from public.referrals r
      where r.referred_id = owner_id
      union
      select r.referrer_id
      from public.referrals r
      join ancestors a on r.referred_id = a.user_id
    )
    select 1 from ancestors where user_id = current_user_id
  ) then
    return jsonb_build_object('status', 'invalid');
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
