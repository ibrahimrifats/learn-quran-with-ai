-- Noor: adversarial QA hardening for mobile API tables, RPCs, and metrics.
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).


-- ---------------------------------------------------------------------------
-- 1. Bound profiles.goals total byte size to prevent direct PostgREST row bloat.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add constraint profiles_goals_total_length_check
  check (octet_length(array_to_string(goals, '')) <= 512);


-- ---------------------------------------------------------------------------
-- 2. Bound user_activity_days.day to prevent future-date DAU/MAU poisoning
--    (both via direct PostgREST writes and mobile API).
-- ---------------------------------------------------------------------------

alter table public.user_activity_days
  add constraint user_activity_days_min_day_check
  check (day >= date '2024-01-01');

create or replace function public.validate_activity_day_not_future()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Allow +1 day past UTC today for readers in UTC+14 time zones.
  if new.day > (now() at time zone 'utc')::date + 1 then
    raise exception 'activity day cannot be in the future' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists user_activity_days_day_range_trigger on public.user_activity_days;
create trigger user_activity_days_day_range_trigger
  before insert or update of day on public.user_activity_days
  for each row execute function public.validate_activity_day_not_future();


-- ---------------------------------------------------------------------------
-- 3. Atomic max-merge RPC for mobile activity sync (eliminates check-then-act
--    lost updates when two devices sync the same day concurrently).
-- ---------------------------------------------------------------------------

create or replace function public.upsert_activity_days(
  p_user_id uuid,
  p_days jsonb
)
returns table (
  day date,
  minutes integer,
  ayat_read integer,
  practice_sessions integer,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null then
    raise exception 'user_id required' using errcode = '22023';
  end if;
  if p_days is null or jsonb_typeof(p_days) <> 'array' then
    raise exception 'days array required' using errcode = '22023';
  end if;

  return query
  with incoming as (
    select
      (item ->> 'day')::date as day,
      max((item ->> 'minutes')::integer) as minutes,
      max((item ->> 'ayat_read')::integer) as ayat_read,
      max((item ->> 'practice_sessions')::integer) as practice_sessions,
      max(coalesce((item ->> 'updated_at')::timestamptz, now())) as updated_at
    from jsonb_array_elements(p_days) as item
    group by (item ->> 'day')::date
  ),
  upserted as (
    insert into public.user_activity_days (user_id, day, minutes, ayat_read, practice_sessions, updated_at)
    select p_user_id, i.day, i.minutes, i.ayat_read, i.practice_sessions, i.updated_at
    from incoming i
    on conflict (user_id, day) do update
    set
      minutes = greatest(public.user_activity_days.minutes, excluded.minutes),
      ayat_read = greatest(public.user_activity_days.ayat_read, excluded.ayat_read),
      practice_sessions = greatest(public.user_activity_days.practice_sessions, excluded.practice_sessions),
      updated_at = case
        when excluded.minutes > public.user_activity_days.minutes
          or excluded.ayat_read > public.user_activity_days.ayat_read
          or excluded.practice_sessions > public.user_activity_days.practice_sessions
        then greatest(public.user_activity_days.updated_at, excluded.updated_at)
        else public.user_activity_days.updated_at
      end
    returning
      public.user_activity_days.day,
      public.user_activity_days.minutes,
      public.user_activity_days.ayat_read,
      public.user_activity_days.practice_sessions,
      public.user_activity_days.updated_at
  )
  select u.day, u.minutes, u.ayat_read, u.practice_sessions, u.updated_at
  from upserted u
  order by u.day asc;
end;
$$;

revoke execute on function public.upsert_activity_days(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.upsert_activity_days(uuid, jsonb) to service_role;


-- ---------------------------------------------------------------------------
-- 4. Cap DAU/MAU queries at today UTC so future-dated rows never poison stats.
-- ---------------------------------------------------------------------------

create or replace function public.admin_audience_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'total', (select count(*) from public.profiles),
    'genders', coalesce((
      select jsonb_object_agg(g, c)
      from (select coalesce(gender, 'unset') as g, count(*) as c from public.profiles group by 1) t
    ), '{}'::jsonb),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('code', code, 'count', c) order by c desc)
      from (
        select country_code as code, count(*) as c
        from public.profiles group by 1 order by 2 desc limit 15
      ) t
    ), '[]'::jsonb),
    'dailyActive', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'count', c) order by d)
      from (
        select day as d, count(*) as c
        from public.user_activity_days
        where day > (now() at time zone 'utc')::date - 14
          and day <= (now() at time zone 'utc')::date
        group by day
      ) t
    ), '[]'::jsonb),
    'monthlyActive', (
      select count(distinct user_id) from public.user_activity_days
      where day > (now() at time zone 'utc')::date - 30
        and day <= (now() at time zone 'utc')::date
    ),
    'feedbackCount', (select count(*) from public.feedback),
    'ramadanPlanCount', (select count(*) from public.ramadan_plans),
    'feedbackStats', jsonb_build_object(
      'total', (select count(*) from public.feedback),
      'ratedCount', (select count(*) from public.feedback where rating is not null),
      'averageRating', (select round(avg(rating)::numeric, 2) from public.feedback where rating is not null),
      'withMessageCount', (select count(*) from public.feedback where message is not null and length(btrim(message)) > 0),
      'signedInCount', (select count(*) from public.feedback where user_id is not null),
      'guestCount', (select count(*) from public.feedback where user_id is null),
      'last7Days', (select count(*) from public.feedback where created_at >= now() - interval '7 days'),
      'byType', coalesce((
        select jsonb_object_agg(t_key, c)
        from (
          select coalesce(feedback_type, 'unset') as t_key, count(*) as c
          from public.feedback group by 1
        ) t
      ), '{}'::jsonb),
      'byArea', coalesce((
        select jsonb_agg(jsonb_build_object('area', area_key, 'count', c) order by c desc)
        from (
          select coalesce(nullif(btrim(area), ''), 'Unspecified') as area_key, count(*) as c
          from public.feedback group by 1 order by 2 desc limit 12
        ) t
      ), '[]'::jsonb),
      'byRating', coalesce((
        select jsonb_object_agg(r_key, c)
        from (
          select rating::text as r_key, count(*) as c
          from public.feedback where rating is not null group by 1
        ) t
      ), '{}'::jsonb)
    )
  );
$$;

revoke execute on function public.admin_audience_stats() from public, anon, authenticated;
grant execute on function public.admin_audience_stats() to service_role;


-- ---------------------------------------------------------------------------
-- 5. Batch-delete expired mobile challenges and rate-limit hits so cleanup
--    never holds long locks during traffic spikes.
-- ---------------------------------------------------------------------------

create or replace function public.cleanup_expired_mobile_state()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.attest_challenges
  where ctid in (
    select ctid from public.attest_challenges
    where expires_at < now()
    limit 5000
  );

  delete from public.rate_limit_hits
  where ctid in (
    select ctid from public.rate_limit_hits
    where expires_at < now()
    limit 5000
  );
end;
$$;

revoke execute on function public.cleanup_expired_mobile_state() from public, anon, authenticated;
grant execute on function public.cleanup_expired_mobile_state() to service_role;
