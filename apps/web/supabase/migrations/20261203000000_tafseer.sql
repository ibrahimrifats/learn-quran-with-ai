-- Noor: tafseer (Quran commentary).
--
-- Empty on purpose: the site shows "Tafseer coming soon" for every ayah until
-- rows exist here. Adding a tafseer is data only, no code change:
--
--   insert into tafseer_sources (id, name, language_code, source_url)
--   values ('en_ibn_kathir', 'Tafsir Ibn Kathir (abridged)', 'en', 'https://…');
--
--   insert into tafseer_entries (source_id, surah, ayah_from, ayah_to, paragraphs)
--   values ('en_ibn_kathir', 1, 1, 1, array['First paragraph…', 'Second…']);
--
-- Only add tafseer from a verified source you have the right to publish.


create table public.tafseer_sources (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  name text not null,
  language_code text not null,
  source_url text,
  -- Lower comes first when a language has several sources.
  priority smallint not null default 100
);

create index tafseer_sources_language_idx on public.tafseer_sources (language_code, priority);

-- One entry can explain a range of ayat (ayah_from..ayah_to), as tafseer
-- often does for verses that belong together.
create table public.tafseer_entries (
  source_id text not null references public.tafseer_sources (id) on delete cascade,
  surah smallint not null check (surah between 1 and 114),
  ayah_from smallint not null check (ayah_from >= 1),
  ayah_to smallint not null,
  paragraphs text[] not null check (cardinality(paragraphs) > 0),
  primary key (source_id, surah, ayah_from),
  check (ayah_to >= ayah_from)
);

-- Serves "all tafseer of surah N from source S" with one index scan.
create index tafseer_entries_surah_idx on public.tafseer_entries (source_id, surah, ayah_from);

alter table public.tafseer_sources enable row level security;
alter table public.tafseer_entries enable row level security;

create policy "Anyone can read tafseer sources" on public.tafseer_sources for select to anon, authenticated using (true);
create policy "Anyone can read tafseer entries" on public.tafseer_entries for select to anon, authenticated using (true);
