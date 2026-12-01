-- Noor: initial schema.
--
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Every table has Row Level Security (RLS): the public publishable key can
-- only READ Quran data and its own profile. Writes to Quran data happen only
-- through the secret key used by `pnpm data:sync`, which bypasses RLS.


-- ---------------------------------------------------------------------------
-- Users: one profile row per Google sign-in, created automatically.
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Copies name, email and photo from Google into profiles on first sign-in.
-- `security definer` lets it write past RLS; the empty search_path stops a
-- malicious schema from hijacking the function (a known Postgres pitfall).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------------
-- Quran data (public, read-only). Filled by `pnpm data:sync`.
-- ---------------------------------------------------------------------------

create table public.languages (
  code text primary key,
  name_english text not null,
  name_native text not null,
  flag text not null,
  direction text not null check (direction in ('ltr', 'rtl')),
  sort_order smallint not null
);

create table public.surahs (
  number smallint primary key check (number between 1 and 114),
  slug text not null unique,
  name_transliterated text not null,
  name_translated text not null,
  name_arabic text not null,
  ayah_count smallint not null,
  juz smallint not null check (juz between 1 and 30),
  revelation_place text not null check (revelation_place in ('meccan', 'medinan'))
);

-- Translated surah meanings, e.g. ('bn', 1, 'সূচনা').
create table public.surah_names (
  language_code text not null,
  surah_number smallint not null references public.surahs (number) on delete cascade,
  name text not null,
  primary key (language_code, surah_number)
);

-- The index of translations. Their text lives in the Storage bucket "quran"
-- as translations/{id}/{surah}.json, served by Supabase's CDN.
create table public.translations (
  id text primary key,
  language_code text not null,
  source_url text not null,
  ayah_count smallint not null
);

create index translations_language_code_idx on public.translations (language_code);

-- A mirror of src/i18n/messages/*.json. Git stays the source of truth (pull
-- requests + tests); this copy serves other clients such as a mobile app.
create table public.ui_messages (
  locale text primary key,
  messages jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.languages enable row level security;
alter table public.surahs enable row level security;
alter table public.surah_names enable row level security;
alter table public.translations enable row level security;
alter table public.ui_messages enable row level security;

create policy "Anyone can read languages" on public.languages for select to anon, authenticated using (true);
create policy "Anyone can read surahs" on public.surahs for select to anon, authenticated using (true);
create policy "Anyone can read surah names" on public.surah_names for select to anon, authenticated using (true);
create policy "Anyone can read translations" on public.translations for select to anon, authenticated using (true);
create policy "Anyone can read UI messages" on public.ui_messages for select to anon, authenticated using (true);


-- ---------------------------------------------------------------------------
-- Storage: public bucket for the per-surah translation JSON (about 150 MB).
-- Public means anyone can download by URL; only the secret key can upload.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('quran', 'quran', true)
on conflict (id) do nothing;
