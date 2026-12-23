-- Noor: "Delete profile" in the apps. Deletes what a reader did and answered,
-- and keeps the sign-in (email, name, photo), so they can come back to an
-- empty profile. Deleting the account itself stays delete_my_account().
--
-- Kept on purpose:
--   referral_codes, referrals  other readers' links and points depend on them,
--                              and a fresh start must not earn a second join
--   feedback                   messages the reader chose to send us
--
-- Append-only migration: earlier migrations are never edited (INVARIANT 11).

create function public.delete_my_history()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  delete from public.ramadan_plans where user_id = v_uid;
  delete from public.user_activity_days where user_id = v_uid;
  delete from public.reading_days where user_id = v_uid;
  delete from public.user_stats where user_id = v_uid;
  delete from public.user_onboarding where user_id = v_uid;

  update public.profiles
  set gender = null,
      country_code = null,
      first_name = null,
      app_language = null,
      goals = '{}',
      arabic_level = null,
      daily_minutes = null,
      reading_style = null,
      onboarding_completed_at = null,
      translation_id = null,
      show_word_by_word = null,
      show_transliteration = null,
      daily_reminder_at = null,
      verse_of_day_on = null,
      night_surahs_on = null,
      updated_at = now()
  where id = v_uid;

  -- Every device is signed out, or another one would upload its copy again.
  delete from auth.sessions where user_id = v_uid;
end;
$$;

revoke execute on function public.delete_my_history() from public, anon;
grant execute on function public.delete_my_history() to authenticated;
