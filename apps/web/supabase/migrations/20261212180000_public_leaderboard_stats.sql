-- Public, aggregate-only statistics for the /leaderboard page.
-- Returns ONLY top 10 country codes with counts and brother/sister counts.
-- Never returns user IDs, names, emails, or individual profile rows.
-- Uses SECURITY DEFINER with a locked search_path so `anon` can read the
-- aggregate without relaxing Row Level Security on `public.profiles`.

create or replace function public.public_leaderboard_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with top_countries as (
    select
      upper(trim(country_code)) as code,
      count(*)::int as count
    from public.profiles
    where country_code is not null
      and length(trim(country_code)) = 2
    group by 1
    order by count desc, code asc
    limit 10
  ),
  gender_counts as (
    select
      count(*) filter (where gender = 'male')::int as male,
      count(*) filter (where gender = 'female')::int as female
    from public.profiles
  )
  select jsonb_build_object(
    'countries', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'count', count) order by count desc, code asc) from top_countries), '[]'::jsonb),
    'genders', jsonb_build_object(
      'male', coalesce((select male from gender_counts), 0),
      'female', coalesce((select female from gender_counts), 0)
    )
  );
$$;

revoke all on function public.public_leaderboard_stats() from public;
grant execute on function public.public_leaderboard_stats() to anon, authenticated;
