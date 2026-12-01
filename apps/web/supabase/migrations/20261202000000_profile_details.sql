-- Noor: profile details (gender, country), first login and last seen.
--
-- A new migration instead of editing the first one: a migration that may
-- already have run must never change, or databases drift apart.


-- ---------------------------------------------------------------------------
-- New columns. Both questions are optional, so both are nullable.
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column gender text check (gender in ('male', 'female', 'other')),
  -- ISO 3166-1 alpha-2 code ("BD", "TR"). The name is shown with
  -- Intl.DisplayNames in the visitor's language, so it is never stored.
  add column country_code text check (country_code ~ '^[A-Z]{2}$'),
  add column first_login_at timestamptz not null default now(),
  add column last_seen_at timestamptz not null default now(),
  -- Set when the user answers or dismisses the optional question, so it is
  -- asked once, not on every device or visit.
  add column details_prompted_at timestamptz;

-- Existing rows: their account creation time is their first login.
update public.profiles p
set first_login_at = u.created_at
from auth.users u
where u.id = p.id;


-- ---------------------------------------------------------------------------
-- What a user may change about themselves: only these three columns.
-- Name, email, photo and timestamps come from Google or the database, so a
-- user cannot edit them through the API (column-level privileges).
-- ---------------------------------------------------------------------------

revoke update on public.profiles from authenticated;
grant update (gender, country_code, details_prompted_at) on public.profiles to authenticated;


-- ---------------------------------------------------------------------------
-- Keep name, email and photo in sync with Google on every sign-in.
-- ---------------------------------------------------------------------------

create function public.handle_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set
    email = new.email,
    full_name = coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', full_name),
    avatar_url = coalesce(new.raw_user_meta_data ->> 'avatar_url', avatar_url),
    updated_at = now()
  where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_updated
  after update of email, raw_user_meta_data on auth.users
  for each row execute function public.handle_user_updated();


-- ---------------------------------------------------------------------------
-- Last seen: the database sets the time (now()), so a client cannot send a
-- fake one. Writes at most once per 5 minutes per user, however often the
-- app calls it, which keeps write load low as users grow.
-- ---------------------------------------------------------------------------

create function public.touch_last_seen()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
  set last_seen_at = now()
  where id = (select auth.uid())
    and last_seen_at < now() - interval '5 minutes';
$$;

revoke execute on function public.touch_last_seen() from public, anon;
grant execute on function public.touch_last_seen() to authenticated;
