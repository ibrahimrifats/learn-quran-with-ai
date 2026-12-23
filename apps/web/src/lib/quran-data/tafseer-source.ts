import "server-only";

import { cacheLife } from "next/cache";

import type { TafseerCoverage, TafseerSourceInfo } from "@/data/ports/quran-ports";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getPublicSupabase } from "@/lib/supabase/server";

/** One stored entry, covering ayah_from..ayah_to of a surah. */
export interface TafseerRecord {
  sourceName: string;
  sourceDescription: string | null;
  languageCode: string;
  ayahFrom: number;
  ayahTo: number;
  paragraphs: string[];
}

interface EntryRow {
  ayah_from: number;
  ayah_to: number;
  paragraphs: string[];
  tafseer_sources: { name: string; description: string | null; language_code: string; priority: number };
}

/**
 * Languages that have at least one tafseer source, sorted. Read on every
 * page that may show "coming soon", so it is cached like the entries.
 */
export async function loadTafseerLanguages(): Promise<string[]> {
  "use cache";

  if (!isSupabaseConfigured) {
    cacheLife("days");
    return [];
  }

  const { data, error } = await getPublicSupabase().from("tafseer_sources").select("language_code");
  if (error) {
    cacheLife("minutes");
    return [];
  }

  cacheLife("days");
  return [...new Set((data ?? []).map((row: { language_code: string }) => row.language_code))].sort();
}

/** One query for the whole language (`tafseer_coverage` in the database). Cached like the entries. */
export async function loadTafseerCoverage(languageCode: string): Promise<TafseerCoverage> {
  "use cache";

  const coverage: TafseerCoverage = { languageCode, surahs: {}, bytes: {} };
  if (!isSupabaseConfigured) {
    cacheLife("days");
    return coverage;
  }

  const { data, error } = await getPublicSupabase().rpc("tafseer_coverage", { p_language: languageCode });
  if (error) {
    cacheLife("minutes");
    return coverage;
  }

  cacheLife("days");
  for (const row of (data ?? []) as { surah: number; ranges: [number, number][]; bytes: number }[]) {
    coverage.surahs[row.surah] = row.ranges;
    coverage.bytes[row.surah] = Number(row.bytes);
  }
  return coverage;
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

  if (!isSupabaseConfigured) {
    cacheLife("days");
    return [];
  }

  const { data, error } = await getPublicSupabase()
    .from("tafseer_entries")
    .select("ayah_from, ayah_to, paragraphs, tafseer_sources!inner(name, description, language_code, priority)")
    .eq("surah", surahNumber)
    .eq("tafseer_sources.language_code", languageCode)
    .order("ayah_from");

  // A failed query is retried within minutes; "no tafseer yet" is a real answer.
  if (error) {
    cacheLife("minutes");
    return [];
  }

  cacheLife("days");
  if (!data?.length) return [];

  const rows = data as unknown as EntryRow[];
  // Several sources in one language: keep only the top-priority one, so an
  // ayah never shows two commentaries mixed together.
  const bestPriority = Math.min(...rows.map((row) => row.tafseer_sources.priority));

  return rows.filter((row) => row.tafseer_sources.priority === bestPriority).map(toRecord);
}

const toRecord = (row: EntryRow): TafseerRecord => ({
  sourceName: row.tafseer_sources.name,
  sourceDescription: row.tafseer_sources.description,
  languageCode: row.tafseer_sources.language_code,
  ayahFrom: row.ayah_from,
  ayahTo: row.ayah_to,
  paragraphs: row.paragraphs,
});

interface SourceRow {
  id: string;
  name: string;
  language_code: string;
  description: string | null;
  source_url: string | null;
}

/**
 * Every tafseer that has text. Cached for minutes, not a day: readers should
 * see a new one soon after its rows are added. Throws when the query fails, so
 * a failure is never cached or shown as "there is no tafseer".
 */
export async function loadTafseerSources(): Promise<TafseerSourceInfo[]> {
  "use cache";
  cacheLife("minutes");
  if (!isSupabaseConfigured) return [];

  const { data, error } = await getPublicSupabase()
    .from("tafseer_sources")
    // The inner join drops sources without text; one row of it is enough.
    .select("id, name, language_code, description, source_url, tafseer_entries!inner(surah)")
    .limit(1, { referencedTable: "tafseer_entries" })
    .order("language_code")
    .order("priority")
    .order("name");
  if (error) throw new Error(`Tafseer sources: ${error.message}`);

  return (data as unknown as SourceRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    languageCode: row.language_code,
    description: row.description,
    sourceUrl: row.source_url,
  }));
}

/** One surah from one tafseer. Throws when the query fails, like the list above. */
export async function loadSourceSurah(surahNumber: number, sourceId: string): Promise<TafseerRecord[]> {
  "use cache";
  cacheLife("days");

  const { data, error } = await getPublicSupabase()
    .from("tafseer_entries")
    .select("ayah_from, ayah_to, paragraphs, tafseer_sources!inner(name, description, language_code, priority)")
    .eq("source_id", sourceId)
    .eq("surah", surahNumber)
    .order("ayah_from");
  if (error) throw new Error(`Tafseer ${sourceId}/${surahNumber}: ${error.message}`);

  return (data as unknown as EntryRow[]).map(toRecord);
}
