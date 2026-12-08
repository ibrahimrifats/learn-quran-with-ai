-- Noor: Ramadan / Quran khatm plans synced once per day for signed-in users
-- (so web, iOS and Android restore the reader's plan and progress on login).
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).
-- One compact row per user: zero N+1 queries, minimal storage, RLS enforced.

create table public.ramadan_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan_id text not null check (length(plan_id) <= 64),
  year smallint not null check (year between 1440 and 1500),
  khatms numeric(4, 2) not null check (khatms >= 0.25 and khatms <= 10),
  days smallint not null check (days between 1 and 365),
  start_date date not null,
  finish_day smallint not null check (finish_day between 1 and 365),
  unit text not null default 'pages' check (unit in ('pages', 'juz')),
  mushaf_edition text not null default 'madani-604' check (mushaf_edition in ('madani-604')),
  fixed_daily smallint check (fixed_daily is null or (fixed_daily between 1 and 604)),
  skipped_pages integer not null default 0 check (skipped_pages >= 0),
  sessions jsonb not null default '[]'::jsonb,
  skip_dates jsonb not null default '[]'::jsonb,
  skip_weekdays jsonb not null default '[]'::jsonb,
  -- Merged inclusive [fromPage, toPage] ranges (e.g. [[1, 120]]) instead of raw events.
  completed_ranges jsonb not null default '[]'::jsonb,
  pages_read integer not null default 0 check (pages_read >= 0),
  plan_updated_at timestamptz not null,
  synced_at timestamptz not null default now()
);

alter table public.ramadan_plans enable row level security;

create policy "Users can read their own Ramadan plan"
  on public.ramadan_plans for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can insert their own Ramadan plan"
  on public.ramadan_plans for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own Ramadan plan"
  on public.ramadan_plans for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own Ramadan plan"
  on public.ramadan_plans for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.ramadan_plans to authenticated;

-- Extend admin_audience_stats() in-place so the Ramadan plan count is returned
-- in the same single query (zero extra round trips, zero N+1).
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
    'ramadanPlanCount', (select count(*) from public.ramadan_plans)
  );
$$;

revoke execute on function public.admin_audience_stats() from public, anon, authenticated;
grant execute on function public.admin_audience_stats() to service_role;
