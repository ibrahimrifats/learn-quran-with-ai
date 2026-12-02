import type { MetadataRoute } from "next";

import { services } from "@/data/services";
import { robotsRules } from "@/lib/seo/robots-rules";
import { absoluteUrl, ALLOW_AI_TRAINING_CRAWLERS } from "@/lib/seo/site-config";
import { tafseerSitemapPath } from "@/lib/seo/sitemap-entries";

/** robots.txt: public pages for search and AI answers; private endpoints for no one. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const tafseerLanguages = await services.tafseer.availableLanguages();

  return {
    rules: robotsRules(ALLOW_AI_TRAINING_CRAWLERS),
    sitemap: [absoluteUrl("/sitemap.xml"), ...tafseerLanguages.map((code) => absoluteUrl(tafseerSitemapPath(code)))],
  };
}
