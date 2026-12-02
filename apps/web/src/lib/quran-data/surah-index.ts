import "server-only";

import { cacheLife } from "next/cache";

import { MOCK_SURAH_LIST } from "@/data/mock/surah-list";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getPublicSupabase } from "@/lib/supabase/server";
import type { SurahSummary } from "@/types/quran";

interface SurahRow {
  number: number;
  slug: string;
  name_transliterated: string;
  name_translated: string;
  name_arabic: string;
  ayah_count: number;
  juz: number;
  revelation_place: SurahSummary["revelationPlace"];
}

/**
 * The 114 surahs, from the Supabase `surahs` table when it is configured.
 *
 * A good result is cached with cacheLife("max"): the list never changes, so
 * the database is asked once. A fallback is cached for minutes only, so the
 * real data returns soon after an outage.
 *
 * Falls back to the built-in list when Supabase is not set up (contributors
 * running the site locally) or fails, so a database outage never takes the
 * site down (graceful degradation).
 */
export async function getSurahIndex(): Promise<SurahSummary[]> {
  "use cache";

  if (!isSupabaseConfigured) {
    cacheLife("max");
    return MOCK_SURAH_LIST;
  }

  const { data, error } = await getPublicSupabase()
    .from("surahs")
    .select("number, slug, name_transliterated, name_translated, name_arabic, ayah_count, juz, revelation_place")
    .order("number");

  if (error || !data || data.length !== MOCK_SURAH_LIST.length) {
    // Cache the fallback only briefly: a short outage must not pin the
    // built-in list for 30 days (one cacheLife call per branch, per Next docs).
    cacheLife("minutes");
    console.warn(`Surah index: using built-in list (${error?.message ?? "table empty or incomplete"})`);
    return MOCK_SURAH_LIST;
  }

  cacheLife("max");

  return (data as SurahRow[]).map((row) => ({
    number: row.number,
    slug: row.slug,
    nameTransliterated: row.name_transliterated,
    nameTranslated: row.name_translated,
    nameArabic: row.name_arabic,
    ayahCount: row.ayah_count,
    juz: row.juz,
    revelationPlace: row.revelation_place,
  }));
}
