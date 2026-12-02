import type { MetadataRoute } from "next";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { services } from "@/data/services";
import { coreSitemap } from "@/lib/seo/sitemap-entries";

/**
 * /sitemap.xml: the main pages and every surah, in every language. About
 * 6,600 URLs, well under the 50,000-per-file limit. Ayah pages with tafseer
 * have their own sitemaps (app/tafseer/sitemap.ts); hreflang lives in each
 * page's <head>, which keeps this file small.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const surahs = await services.surahs.list("en");
  return coreSitemap(surahs, SUPPORTED_LOCALE_CODES);
}
