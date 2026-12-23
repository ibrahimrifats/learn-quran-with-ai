-- Noor: the rest of the onboarding answers, exact ayat in the Ramadan plan,
-- and one query that says what a language's tafseer covers.
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).


-- ---------------------------------------------------------------------------
-- Onboarding answers that were only on the phone. Null means "not answered".
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists translation_id text check (translation_id ~ '^[a-z0-9_]{1,64}$'),
  add column if not exists show_word_by_word boolean,
  add column if not exists show_transliteration boolean,
  -- "HH:MM" in the reader's own time zone. Null: no daily reminder.
  add column if not exists daily_reminder_at text check (daily_reminder_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  add column if not exists verse_of_day_on boolean,
  add column if not exists night_surahs_on boolean;

grant update (
  translation_id,
  show_word_by_word,
  show_transliteration,
  daily_reminder_at,
  verse_of_day_on,
  night_surahs_on
) on public.profiles to authenticated;


-- ---------------------------------------------------------------------------
-- Exact ayat read, as [khatm, from, to]: khatm counts from 1, from and to are
-- ayah indexes 0..6235 (contract 9.2). Null: written by a client that counts
-- whole pages only, so completed_ranges is all there is.
-- ---------------------------------------------------------------------------

alter table public.ramadan_plans
  add column if not exists completed_ayahs jsonb
    check (
      completed_ayahs is null
      or (jsonb_typeof(completed_ayahs) = 'array' and jsonb_array_length(completed_ayahs) <= 2000)
    );


-- ---------------------------------------------------------------------------
-- What the best tafseer of one language covers: one row per surah with its
-- ranges and text size. Replaces 114 queries that fetched the whole
-- commentary only to count it.
-- ---------------------------------------------------------------------------

create or replace function public.tafseer_coverage(p_language text)
returns table (surah smallint, ranges jsonb, bytes bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with ranked as (
    select
      e.surah, e.ayah_from, e.ayah_to, e.paragraphs, s.priority,
      min(s.priority) over (partition by e.surah) as best
    from public.tafseer_entries e
    join public.tafseer_sources s on s.id = e.source_id
    where s.language_code = p_language
  )
  select
    r.surah,
    jsonb_agg(jsonb_build_array(r.ayah_from, r.ayah_to) order by r.ayah_from),
    sum(octet_length(to_json(r.paragraphs)::text))
  from ranked r
  where r.priority = r.best
  group by r.surah
  order by r.surah;
$$;

revoke execute on function public.tafseer_coverage(text) from public;
grant execute on function public.tafseer_coverage(text) to anon, authenticated, service_role;
