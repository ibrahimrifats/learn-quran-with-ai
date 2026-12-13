import type { NextRequest } from "next/server";

import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { SITE_URL } from "@/config/site-url";
import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
} from "@/lib/mobile/mobile-guard";
import { getAdminSupabase } from "@/lib/supabase/admin";

const DEFAULT_AUDIO_BASE = "https://everyayah.com/data/Alafasy_128kbps";

function absoluteDataBaseUrl(): string {
  if (QURAN_DATA_PUBLIC_URL.startsWith("http://") || QURAN_DATA_PUBLIC_URL.startsWith("https://")) {
    return QURAN_DATA_PUBLIC_URL;
  }
  return `${SITE_URL}${QURAN_DATA_PUBLIC_URL.startsWith("/") ? "" : "/"}${QURAN_DATA_PUBLIC_URL}`;
}

export async function GET(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "read",
    requireAppToken: true,
    userAuth: "none",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  let minVersion: string | null = null;
  if (guard.context.clientId) {
    const { data } = await admin
      .from("app_clients")
      .select("min_version")
      .eq("id", guard.context.clientId)
      .maybeSingle();
    minVersion = (data?.min_version as string | null) ?? null;
  }

  const audioBaseUrl = (process.env.NEXT_PUBLIC_RECITATION_BASE_URL || DEFAULT_AUDIO_BASE).replace(
    /\/+$/,
    "",
  );
  const audioFallbackUrl =
    (process.env.NEXT_PUBLIC_RECITATION_FALLBACK_URL ?? "").replace(/\/+$/, "") || null;

  return mobileJson({
    minVersion,
    dataBaseUrl: absoluteDataBaseUrl(),
    audioBaseUrl,
    audioFallbackUrl,
    syncIntervalSeconds: 900,
    maxActivityBatchSize: 100,
  });
}
