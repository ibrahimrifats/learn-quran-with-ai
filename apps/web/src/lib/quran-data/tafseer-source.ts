import "server-only";

import { cacheLife } from "next/cache";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getPublicSupabase } from "@/lib/supabase/server";

/** One stored entry, covering ayah_from..ayah_to of a surah. */
export interface TafseerRecord {
  sourceName: string;
  languageCode: string;
  ayahFrom: number;
  ayahTo: number;
  paragraphs: string[];
}

interface EntryRow {
  ayah_from: number;
  ayah_to: number;
  paragraphs: string[];
  tafseer_sources: { name: string; language_code: string; priority: number };
}

/**
 * All tafseer of one surah in one language, from the best-priority source
 * that has any. Empty when there is none (the UI shows "coming soon"), when
 * Supabase is not configured, or when the query fails: tafseer is optional,
 * so it must never break the reader.
 *
 * Cached for a day: tafseer changes rarely, but new rows should appear
 * without a redeploy.
 */
export async function loadSurahTafseer(surahNumber: number, languageCode: string): Promise<TafseerRecord[]> {
  "use cache";
  cacheLife("days");

  if (!isSupabaseConfigured) return [];

  const { data, error } = await getPublicSupabase()
    .from("tafseer_entries")
    .select("ayah_from, ayah_to, paragraphs, tafseer_sources!inner(name, language_code, priority)")
    .eq("surah", surahNumber)
    .eq("tafseer_sources.language_code", languageCode)
    .order("ayah_from");

  if (error || !data?.length) return [];

  const rows = data as unknown as EntryRow[];
  // Several sources in one language: keep only the top-priority one, so an
  // ayah never shows two commentaries mixed together.
  const bestPriority = Math.min(...rows.map((row) => row.tafseer_sources.priority));

  return rows
    .filter((row) => row.tafseer_sources.priority === bestPriority)
    .map((row) => ({
      sourceName: row.tafseer_sources.name,
      languageCode: row.tafseer_sources.language_code,
      ayahFrom: row.ayah_from,
      ayahTo: row.ayah_to,
      paragraphs: row.paragraphs,
    }));
}
