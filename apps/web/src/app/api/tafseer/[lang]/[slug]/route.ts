import type { NextRequest } from "next/server";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { services } from "@/data/services";
import { compactTafseer } from "@/lib/quran-data/tafseer-compact";

const SLUG_PATTERN = /^[a-z0-9-]{1,40}$/;

/**
 * A whole surah's tafseer, as ranges. The reader loads it when its tafseer
 * sheet first opens (not with the page, so surah pages stay small), and
 * Settings downloads all 114 of these for offline reading.
 *
 * Same answer for everyone, so browsers and the CDN cache it for a day.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/tafseer/[lang]/[slug]">) {
  const { lang, slug } = await ctx.params;

  // Validate before touching the database: unknown values get a cheap 400.
  if (!SUPPORTED_LOCALE_CODES.includes(lang) || !SLUG_PATTERN.test(slug)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  // Unknown slugs and surahs without tafseer both give an empty list ("coming soon").
  const tafseer = await services.tafseer.forSurah(slug, lang);

  return Response.json(compactTafseer(tafseer), {
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
