-- Noor: mobile profile onboarding fields, activity counters, and self-service
-- account deletion (App Store requirement).
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).


-- ---------------------------------------------------------------------------
-- Profiles: onboarding answers & preferences + widened column-level UPDATE.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists first_name text
    check (first_name is null or length(first_name) <= 80),
  add column if not exists app_language text
    check (app_language is null or length(app_language) <= 16),
  add column if not exists goals text[] not null default '{}'
    check (cardinality(goals) <= 10),
  add column if not exists arabic_level text
    check (arabic_level is null or length(arabic_level) <= 32),
  add column if not exists daily_minutes smallint
    check (daily_minutes is null or daily_minutes between 1 and 600),
  add column if not exists reading_style text
    check (reading_style is null or length(reading_style) <= 32),
  add column if not exists onboarding_completed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

grant update (
  first_name,
  app_language,
  goals,
  arabic_level,
  daily_minutes,
  reading_style,
  onboarding_completed_at,
  updated_at
) on public.profiles to authenticated;


-- ---------------------------------------------------------------------------
-- Activity days: counters synced across devices (max-merged per day).
-- ---------------------------------------------------------------------------

alter table public.user_activity_days
  add column if not exists minutes integer not null default 0
    check (minutes >= 0 and minutes <= 1440),
  add column if not exists ayat_read integer not null default 0
    check (ayat_read >= 0 and ayat_read <= 10000),
  add column if not exists practice_sessions integer not null default 0
    check (practice_sessions >= 0 and practice_sessions <= 1000),
  add column if not exists updated_at timestamptz not null default now();

create policy "Users read their own activity days"
  on public.user_activity_days for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users insert their own activity days"
  on public.user_activity_days for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users update their own activity days"
  on public.user_activity_days for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update on public.user_activity_days to authenticated;


-- ---------------------------------------------------------------------------
-- RPC: delete_my_account().
-- Callable only by an authenticated user; deletes their own data and auth
-- record. Foreign keys cascade profiles, user_activity_days, ramadan_plans
-- and null out feedback.user_id.
-- ---------------------------------------------------------------------------

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  delete from public.ramadan_plans where user_id = v_uid;
  delete from public.user_activity_days where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
