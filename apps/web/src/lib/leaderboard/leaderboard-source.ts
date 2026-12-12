import "server-only";

import { cacheLife } from "next/cache";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getPublicSupabase } from "@/lib/supabase/server";

export interface RawPublicLeaderboardStats {
  countries: { code: string; count: number }[];
  genders: { male: number; female: number };
}

/**
 * Reads aggregate-only community stats from the `public_leaderboard_stats` RPC.
 *
 * Uses the anonymous public client (no cookies) and `"use cache"` so the
 * leaderboard page stays static/cached for all visitors and never hits
 * Supabase per request. Returns `null` on missing config or RPC failure so
 * the adapter falls back gracefully.
 */
export async function loadPublicLeaderboardStats(): Promise<RawPublicLeaderboardStats | null> {
  "use cache";

  if (!isSupabaseConfigured) {
    cacheLife("hours");
    return null;
  }

  try {
    const { data, error } = await getPublicSupabase().rpc("public_leaderboard_stats");
    if (error || !data || typeof data !== "object") {
      cacheLife("minutes");
      return null;
    }

    const rawCountries = Array.isArray(data.countries) ? data.countries : [];
    const countries = rawCountries
      .filter(
        (row: unknown): row is { code: string; count: number } =>
          typeof row === "object" &&
          row !== null &&
          typeof (row as { code?: unknown }).code === "string" &&
          Number.isFinite(Number((row as { count?: unknown }).count)),
      )
      .map((row: { code: string; count: number }) => ({
        code: row.code.toUpperCase(),
        count: Math.max(0, Math.floor(Number(row.count))),
      }));

    const rawGenders = (data.genders ?? {}) as { male?: unknown; female?: unknown };
    const male = Math.max(0, Math.floor(Number(rawGenders.male ?? 0) || 0));
    const female = Math.max(0, Math.floor(Number(rawGenders.female ?? 0) || 0));

    cacheLife("hours");
    return { countries, genders: { male, female } };
  } catch {
    cacheLife("minutes");
    return null;
  }
}
