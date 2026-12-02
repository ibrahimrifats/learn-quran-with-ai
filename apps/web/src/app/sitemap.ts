import type { MetadataRoute } from "next";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { routes } from "@/config/site-navigation";
import { SITE_URL } from "@/config/site-url";
import { services } from "@/data/services";
import { withLocale } from "@/lib/locale-path";

/**
 * sitemap.xml: every surah in every language, plus the main pages. About
 * 6,600 URLs, well under the 50,000-per-file limit search engines accept.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const surahs = await services.surahs.list("en");
  const paths = [
    routes.home,
    routes.surahList,
    routes.faq,
    routes.privacy,
    ...surahs.map((surah) => routes.surah(surah.slug)),
  ];

  return SUPPORTED_LOCALE_CODES.flatMap((locale) =>
    paths.map((path) => ({
      url: `${SITE_URL}${withLocale(locale, path)}`,
      changeFrequency: "monthly" as const,
      priority: path === routes.home ? 1 : 0.7,
    })),
  );
}
