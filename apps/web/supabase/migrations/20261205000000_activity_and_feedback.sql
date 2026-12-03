-- Noor: activity days (for DAU / MAU), feedback, and admin statistics.
--
-- A new migration; earlier ones are never edited.


-- ---------------------------------------------------------------------------
-- Activity: one row per signed-in user per UTC day. This is what makes
-- "daily active users" possible; `last_seen_at` alone is overwritten on
-- every visit and keeps no history. RLS is on with no policies, so only the
-- security-definer function below and the secret key can touch it.
-- ---------------------------------------------------------------------------

create table public.user_activity_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create index user_activity_days_day_idx on public.user_activity_days (day);

alter table public.user_activity_days enable row level security;

-- Same function as before, now also recording today. The activity insert is
-- outside the 5-minute guard so the first visit of a UTC day is always
-- counted; `on conflict do nothing` keeps it one row per user per day.
create or replace function public.touch_last_seen()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    return;
  end if;

  update public.profiles
  set last_seen_at = now()
  where id = current_user_id
    and last_seen_at < now() - interval '5 minutes';

  insert into public.user_activity_days (user_id, day)
  values (current_user_id, (now() at time zone 'utc')::date)
  on conflict do nothing;
end;
$$;

revoke execute on function public.touch_last_seen() from public, anon;
grant execute on function public.touch_last_seen() to authenticated;


-- ---------------------------------------------------------------------------
-- Feedback. Anyone may INSERT (guests need an email); nobody may read it
-- through the public API. The admin dashboard reads it with the secret key.
-- ---------------------------------------------------------------------------

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text check (email is null or (length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  rating smallint check (rating between 1 and 5),
  message text check (message is null or (length(btrim(message)) > 0 and length(message) <= 1000)),
  locale text check (locale is null or length(locale) <= 12),
  page_path text check (page_path is null or length(page_path) <= 200),
  created_at timestamptz not null default now(),
  -- Rating or message must be present; guests must leave an email.
  constraint feedback_has_content check (rating is not null or message is not null),
  constraint feedback_has_contact check (user_id is not null or email is not null)
);

create index feedback_created_at_idx on public.feedback (created_at desc);

alter table public.feedback enable row level security;

create policy "Anyone can send feedback"
  on public.feedback for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

grant insert on public.feedback to anon, authenticated;

-- Spam brake: one feedback per user or email per minute.
create function public.feedback_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.feedback f
    where f.created_at > now() - interval '1 minute'
      and ((new.user_id is not null and f.user_id = new.user_id)
        or (new.email is not null and lower(f.email) = lower(new.email)))
  ) then
    raise exception 'feedback rate limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger feedback_rate_limit_trigger
  before insert on public.feedback
  for each row execute function public.feedback_rate_limit();


-- ---------------------------------------------------------------------------
-- Admin statistics. Callable only with the secret key (service_role); the
-- app checks the admin email before it ever calls them.
-- ---------------------------------------------------------------------------

create index profiles_created_at_idx on public.profiles (created_at desc, id desc);

create function public.admin_audience_stats()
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
    'feedbackCount', (select count(*) from public.feedback)
  );
$$;

revoke execute on function public.admin_audience_stats() from public, anon, authenticated;
grant execute on function public.admin_audience_stats() to service_role;
