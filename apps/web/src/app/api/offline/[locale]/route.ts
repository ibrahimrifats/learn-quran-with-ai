import { cacheLife } from "next/cache";
import type { NextRequest } from "next/server";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { services } from "@/data/services";
import type { OfflineIndex } from "@/data/ports/offline-ports";

/** JSON around each entry's text (language, source, ayah numbers): about this many bytes. */
const ENTRY_OVERHEAD_BYTES = 200;
const FALLBACK_LANGUAGE = "en";

/**
 * Everything the offline downloader needs to plan, in one small request:
 * the 114 surahs (for page and audio URLs) and the tafseer download size,
 * so Settings can say "≈ 9 MB" before the reader decides.
 *
 * Two queries at most, cached for days (tafseer changes rarely). A surah the
 * language lacks counts at its English size, as /api/tafseer serves it.
 */
async function buildOfflineIndex(locale: string): Promise<OfflineIndex> {
  "use cache";
  cacheLife("days");

  const [surahs, own, fallback] = await Promise.all([
    services.surahs.list(locale),
    services.tafseer.coverage(locale),
    services.tafseer.coverage(FALLBACK_LANGUAGE),
  ]);
  let tafseerBytes = 0;
  let tafseerLanguage: string | null = null;

  for (const { number } of surahs) {
    const source = own.surahs[number] ? own : fallback;
    if (!source.surahs[number]) continue;
    tafseerBytes += source.bytes[number] + source.surahs[number].length * ENTRY_OVERHEAD_BYTES;
    tafseerLanguage ??= source.languageCode;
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
