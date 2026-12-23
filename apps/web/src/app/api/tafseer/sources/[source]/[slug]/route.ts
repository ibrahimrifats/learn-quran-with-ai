import type { NextRequest } from "next/server";

import { services } from "@/data/services";
import { compactTafseer } from "@/lib/quran-data/tafseer-compact";

const SOURCE_PATTERN = /^[a-z0-9_]{1,64}$/;
const SLUG_PATTERN = /^[a-z0-9-]{1,40}$/;

/** A surah from the tafseer the reader chose, as ranges like /api/tafseer/{lang}/{slug}. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/tafseer/sources/[source]/[slug]">) {
  const { source, slug } = await ctx.params;
  if (!SOURCE_PATTERN.test(source) || !SLUG_PATTERN.test(slug)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const tafseer = await services.tafseer.forSurahFromSource(slug, source);
    if (!tafseer) {
      return Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
    }
    return Response.json(compactTafseer(tafseer), {
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch {
    return Response.json({ error: "Unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
