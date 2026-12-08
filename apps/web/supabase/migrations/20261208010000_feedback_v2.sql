-- Noor: extended feedback fields matching the Noor Home feedback popup design
-- (type, area, optional ayah ref & translation for content reports, optional
-- device info, and optional email for guests).
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).

alter table public.feedback
  add column if not exists feedback_type text
    check (feedback_type is null or feedback_type in ('bug', 'idea', 'content', 'praise')),
  add column if not exists area text
    check (area is null or length(area) <= 40),
  add column if not exists ayah_ref text
    check (ayah_ref is null or length(ayah_ref) <= 32),
  add column if not exists translation_name text
    check (translation_name is null or length(translation_name) <= 120),
  add column if not exists device_info jsonb;

-- "Want a reply?" is optional for guests as well as signed-in users.
alter table public.feedback
  drop constraint if exists feedback_has_contact;

-- Extend admin_audience_stats() in-place so feedback statistics (by type,
-- area, rating, average, signed-in vs guest, last 7 days) come back in the
-- same single RPC call with zero N+1 queries.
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
        group by day
      ) t
    ), '[]'::jsonb),
    'monthlyActive', (
      select count(distinct user_id) from public.user_activity_days
      where day > (now() at time zone 'utc')::date - 30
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
