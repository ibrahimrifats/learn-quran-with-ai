import type { NextRequest } from "next/server";

import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import {
  clampClientTimestamp,
  mobileActivityBatchSchema,
  type ActivityDayRow,
} from "@/lib/mobile/sync-merge";
import { isDate } from "@/lib/ramadan/dates";
import { getAdminSupabase } from "@/lib/supabase/admin";

const MAX_ACTIVITY_READ_ROWS = 366;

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

  const since = request.nextUrl.searchParams.get("since")?.trim() ?? null;
  if (since && !isDate(since)) {
    return mobileError(400, "invalid_since_date");
  }

  let query = admin
    .from("user_activity_days")
    .select("day, minutes, ayat_read, practice_sessions, updated_at")
    .eq("user_id", guard.context.userId!)
    .order("day", { ascending: true })
    .limit(MAX_ACTIVITY_READ_ROWS);

  if (since) {
    query = query.gte("day", since);
  }

  const { data, error } = await query;
  if (error) return mobileError(500, "activity_read_failed");

  return mobileJson({ days: (data ?? []) as ActivityDayRow[] });
}

export async function POST(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "sync",
    requireAppToken: true,
    userAuth: "required",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const parsed = await readMobileJsonBody(request, mobileActivityBatchSchema);
  if (!parsed.ok) return parsed.response;

  const userId = guard.context.userId!;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const payload = parsed.data.days.map((item) => ({
    day: item.day,
    minutes: item.minutes,
    ayat_read: item.ayat_read,
    practice_sessions: item.practice_sessions,
    updated_at: item.updated_at
      ? (clampClientTimestamp(item.updated_at, nowMs)?.iso ?? nowIso)
      : nowIso,
  }));

  // Atomic max-merge in Postgres avoids check-then-act lost updates across devices.
  const { data, error } = await admin.rpc("upsert_activity_days", {
    p_user_id: userId,
    p_days: payload,
  });

  if (error) return mobileError(500, "activity_write_failed");

  return mobileJson({ days: (data ?? []) as ActivityDayRow[] });
}
