import type { NextRequest } from "next/server";

import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import {
  mergeProfileSnapshot,
  mobileProfileSchema,
  type ProfileSnapshotRow,
} from "@/lib/mobile/sync-merge";
import { getAdminSupabase } from "@/lib/supabase/admin";

const PROFILE_COLUMNS =
  "id, first_name, full_name, gender, country_code, app_language, goals, arabic_level, daily_minutes, reading_style, onboarding_completed_at, details_prompted_at, translation_id, show_word_by_word, show_transliteration, daily_reminder_at, verse_of_day_on, night_surahs_on, updated_at";

export async function GET(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "sync",
    requireAppToken: true,
    userAuth: "required",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const { data, error } = await admin
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", guard.context.userId!)
    .maybeSingle<ProfileSnapshotRow>();

  if (error) return mobileError(500, "profile_read_failed");
  if (!data) return mobileError(404, "profile_not_found");

  return mobileJson({ profile: data });
}

export async function PUT(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "sync",
    requireAppToken: true,
    userAuth: "required",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const parsed = await readMobileJsonBody(request, mobileProfileSchema);
  if (!parsed.ok) return parsed.response;

  const userId = guard.context.userId!;
  const MAX_CONCURRENCY_RETRIES = 2;

  for (let attempt = 0; attempt <= MAX_CONCURRENCY_RETRIES; attempt++) {
    const { data: existing, error: readError } = await admin
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", userId)
      .maybeSingle<ProfileSnapshotRow>();

    if (readError) return mobileError(500, "profile_read_failed");
    if (!existing) return mobileError(404, "profile_not_found");

    const { merged, changed } = mergeProfileSnapshot(existing, parsed.data);
    if (!changed) {
      return mobileJson({ profile: merged, updated: false });
    }

    // Optimistic lock on updated_at prevents a slower stale write from clobbering a newer one.
    const { data: saved, error: updateError } = await admin
      .from("profiles")
      .update({
        first_name: merged.first_name,
        gender: merged.gender,
        country_code: merged.country_code,
        app_language: merged.app_language,
        goals: merged.goals,
        arabic_level: merged.arabic_level,
        daily_minutes: merged.daily_minutes,
        reading_style: merged.reading_style,
        onboarding_completed_at: merged.onboarding_completed_at,
        details_prompted_at: merged.details_prompted_at,
        translation_id: merged.translation_id,
        show_word_by_word: merged.show_word_by_word,
        show_transliteration: merged.show_transliteration,
        daily_reminder_at: merged.daily_reminder_at,
        verse_of_day_on: merged.verse_of_day_on,
        night_surahs_on: merged.night_surahs_on,
        updated_at: merged.updated_at,
      })
      .eq("id", userId)
      .eq("updated_at", existing.updated_at)
      .select(PROFILE_COLUMNS)
      .maybeSingle<ProfileSnapshotRow>();

    if (updateError) return mobileError(500, "profile_write_failed");
    if (saved) {
      return mobileJson({ profile: saved, updated: true });
    }
  }

  return mobileError(409, "profile_conflict");
}
