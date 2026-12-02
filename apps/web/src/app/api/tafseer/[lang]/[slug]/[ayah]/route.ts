import type { NextRequest } from "next/server";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { services } from "@/data/services";

const MAX_AYAH = 286;

/**
 * One ayah's tafseer in a chosen language, for the "Read in Bangla" button
 * shown when the visitor's language has no tafseer yet. Loaded only on
 * click, so surah pages stay small and static.
 *
 * Same answer for everyone, so browsers and the CDN cache it for a day.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/tafseer/[lang]/[slug]/[ayah]">) {
  const { lang, slug, ayah } = await ctx.params;
  const ayahNumber = Number(ayah);

  // Validate before touching the database: unknown values get a cheap 400.
  if (!SUPPORTED_LOCALE_CODES.includes(lang) || !Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > MAX_AYAH) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const tafseer = await services.tafseer.forAyah(slug, ayahNumber, lang);
  // The reader falls back to English; this endpoint answers only for the language asked.
  if (!tafseer || tafseer.languageCode !== lang) {
    return Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
  }

  return Response.json(tafseer, {
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
