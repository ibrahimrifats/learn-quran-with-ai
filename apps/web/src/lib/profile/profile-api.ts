import type { SupabaseClient } from "@supabase/supabase-js";

import { COUNTRY_CODES, type CountryCode } from "@/config/countries";

/**
 * Reading and writing the signed-in user's own profile. Each function takes
 * the Supabase client as a parameter (dependency injection), so it works
 * with the browser client today and a test fake or server client later.
 *
 * Security is enforced by the database, not here: Row Level Security limits
 * a user to their own row, column privileges allow only these three
 * columns, and CHECK constraints reject invalid values. The checks below
 * just give a quick, clear failure before a network call.
 */

export const GENDERS = ["male", "female", "other"] as const;
export type Gender = (typeof GENDERS)[number];

export interface ProfileDetails {
  gender: Gender | null;
  countryCode: CountryCode | null;
  /** Null until the user answered or dismissed the optional question. */
  promptedAt: string | null;
}

const isGender = (value: unknown): value is Gender => GENDERS.includes(value as Gender);
const isCountryCode = (value: unknown): value is CountryCode => COUNTRY_CODES.includes(value as CountryCode);

export async function fetchProfileDetails(supabase: SupabaseClient, userId: string): Promise<ProfileDetails | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("gender, country_code, details_prompted_at")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    gender: isGender(data.gender) ? data.gender : null,
    countryCode: isCountryCode(data.country_code) ? data.country_code : null,
    promptedAt: data.details_prompted_at,
  };
}

/** Saves the answers (both optional) and marks the question as asked. */
export async function saveProfileDetails(
  supabase: SupabaseClient,
  userId: string,
  details: { gender: Gender | null; countryCode: CountryCode | null },
): Promise<boolean> {
  if (details.gender !== null && !isGender(details.gender)) return false;
  if (details.countryCode !== null && !isCountryCode(details.countryCode)) return false;

  const { error } = await supabase
    .from("profiles")
    .update({
      gender: details.gender,
      country_code: details.countryCode,
      details_prompted_at: new Date().toISOString(),
    })
    .eq("id", userId);

  return !error;
}

/** "Not now": remember the choice so the question is not asked again. */
export async function dismissProfilePrompt(supabase: SupabaseClient, userId: string): Promise<void> {
  await supabase.from("profiles").update({ details_prompted_at: new Date().toISOString() }).eq("id", userId);
}

/** Updates last seen. The database sets the time and limits it to once per 5 minutes. */
export async function touchLastSeen(supabase: SupabaseClient): Promise<void> {
  await supabase.rpc("touch_last_seen");
}
