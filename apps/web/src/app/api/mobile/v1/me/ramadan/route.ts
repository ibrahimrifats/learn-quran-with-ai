import type { NextRequest } from "next/server";

import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import { mergeRamadanRow, mobileRamadanPutSchema, type MobileRamadanRow } from "@/lib/mobile/sync-merge";
import { getAdminSupabase } from "@/lib/supabase/admin";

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
    .from("ramadan_plans")
    .select("*")
    .eq("user_id", guard.context.userId!)
    .maybeSingle<MobileRamadanRow>();

  if (error) return mobileError(500, "ramadan_read_failed");

  return mobileJson({ plan: data ?? null });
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

  const parsed = await readMobileJsonBody(request, mobileRamadanPutSchema);
  if (!parsed.ok) return parsed.response;

  const userId = guard.context.userId!;
  type RamadanPlanDbRow = MobileRamadanRow & { synced_at?: string };
  const MAX_CONCURRENCY_RETRIES = 2;

  for (let attempt = 0; attempt <= MAX_CONCURRENCY_RETRIES; attempt++) {
    const { data: existing, error: readError } = await admin
      .from("ramadan_plans")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle<RamadanPlanDbRow>();

    if (readError) return mobileError(500, "ramadan_read_failed");

    const merged = mergeRamadanRow(userId, existing ?? null, parsed.data);
    const nextSyncedAt = new Date().toISOString();

    if (!existing) {
      const { data: inserted, error: insertError } = await admin
        .from("ramadan_plans")
        .insert({ ...merged, synced_at: nextSyncedAt })
        .select("*")
        .single<MobileRamadanRow>();

      if (!insertError && inserted) {
        return mobileJson({ plan: inserted });
      }
      if (insertError?.code === "23505") {
        // Concurrent first insert won; retry with the newly created row.
        continue;
      }
      return mobileError(500, "ramadan_write_failed");
    }

    // Optimistic lock on synced_at prevents concurrent device writes from dropping completed_ranges.
    let updateQuery = admin
      .from("ramadan_plans")
      .update({ ...merged, synced_at: nextSyncedAt })
      .eq("user_id", userId);

    if (existing.synced_at) {
      updateQuery = updateQuery.eq("synced_at", existing.synced_at);
    }

    const { data: saved, error: updateError } = await updateQuery
      .select("*")
      .maybeSingle<MobileRamadanRow>();

    if (updateError) return mobileError(500, "ramadan_write_failed");
    if (saved) {
      return mobileJson({ plan: saved });
    }
  }

  return mobileError(409, "ramadan_conflict");
}

/** "Start again": progress merges by union, so an old plan must be removed first. */
export async function DELETE(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "sync",
    requireAppToken: true,
    userAuth: "required",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const { error } = await admin.from("ramadan_plans").delete().eq("user_id", guard.context.userId!);
  if (error) return mobileError(500, "ramadan_delete_failed");
  return mobileJson({ plan: null });
}
