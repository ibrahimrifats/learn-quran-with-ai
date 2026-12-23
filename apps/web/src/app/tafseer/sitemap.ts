import type { MetadataRoute } from "next";

import { services } from "@/data/services";
import { tafseerSitemap } from "@/lib/seo/sitemap-entries";

/**
 * /tafseer/sitemap/{language}.xml: one sitemap per language that has
 * tafseer (today Bangla). Only ayah pages with real tafseer are listed;
 * the rest are `noindex` (see the ayah page).
 */
export async function generateSitemaps() {
  const languages = await services.tafseer.availableLanguages();
  return languages.map((id) => ({ id }));
}

export default async function sitemap({ id }: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const languageCode = await id;
  const [coverage, surahs] = await Promise.all([services.tafseer.coverage(languageCode), services.surahs.list("en")]);
  return tafseerSitemap(coverage, surahs);
}
