import { cacheLife } from "next/cache";
import type { NextRequest } from "next/server";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { services } from "@/data/services";
import type { OfflineIndex } from "@/data/ports/offline-ports";
import { compactTafseer } from "@/lib/quran-data/tafseer-compact";

/** Supabase is asked a few surahs at a time, not 114 queries at once. */
const BATCH_SIZE = 12;

/**
 * Everything the offline downloader needs to plan, in one small request:
 * the 114 surahs (for page and audio URLs) and the tafseer download size,
 * so Settings can say "≈ 9 MB" before the reader decides.
 *
 * Computed once per language and cached for days (tafseer changes rarely);
 * the size is measured exactly as /api/tafseer/{lang}/{slug} serves it.
 */
async function buildOfflineIndex(locale: string): Promise<OfflineIndex> {
  "use cache";
  cacheLife("days");

  const surahs = await services.surahs.list(locale);
  const encoder = new TextEncoder();
  let tafseerBytes = 0;
  let tafseerLanguage: string | null = null;

  for (let start = 0; start < surahs.length; start += BATCH_SIZE) {
    const batch = surahs.slice(start, start + BATCH_SIZE);
    const lists = await Promise.all(batch.map((surah) => services.tafseer.forSurah(surah.slug, locale)));

    for (const list of lists) {
      tafseerBytes += encoder.encode(JSON.stringify(compactTafseer(list))).length;
      tafseerLanguage ??= list[0]?.languageCode ?? null;
    }
  }

  return {
    surahs: surahs.map(({ number, slug, ayahCount, nameTransliterated }) => ({
      number,
      slug,
      ayahCount,
      name: nameTransliterated,
    })),
    // Null when every surah answered "coming soon": there is nothing to download.
    tafseer: tafseerLanguage ? { bytes: tafseerBytes, languageCode: tafseerLanguage } : null,
  };
}

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/offline/[locale]">) {
  const { locale } = await ctx.params;
  if (!SUPPORTED_LOCALE_CODES.includes(locale)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  return Response.json(await buildOfflineIndex(locale), {
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
