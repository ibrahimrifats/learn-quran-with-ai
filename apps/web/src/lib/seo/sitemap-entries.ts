import type { MetadataRoute } from "next";

import { routes } from "@/config/site-navigation";
import { withLocale } from "@/lib/locale-path";
import type { SurahSummary, Tafseer } from "@/types/quran";

import { absoluteUrl } from "./site-config";

/** Pages that exist in every language. Planned routes (juz, blog…) join when they are built. */
export function corePaths(surahs: Pick<SurahSummary, "slug">[]) {
  return [routes.home, routes.surahList, routes.about, routes.faq, routes.privacy, ...surahs.map((s) => routes.surah(s.slug))];
}

/** Pages that exist in English only, indexed at their unprefixed canonical URL. */
export const ENGLISH_ONLY_SITEMAP_PATHS = [routes.leaderboard, routes.whoBuiltIt, routes.privacyPolicy] as const;

export function coreSitemap(surahs: Pick<SurahSummary, "slug">[], locales: readonly string[]): MetadataRoute.Sitemap {
  const paths = corePaths(surahs);
  const localized = locales.flatMap((locale) =>
    paths.map((path) => ({
      url: absoluteUrl(withLocale(locale, path)),
      changeFrequency: "monthly" as const,
      priority: path === routes.home ? 1 : 0.7,
    })),
  );
  const englishOnly = ENGLISH_ONLY_SITEMAP_PATHS.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...localized, ...englishOnly];
}

/**
 * Ayah pages worth indexing in one language: those with that language's own
 * tafseer. Entries from the English fallback are skipped, matching the
 * `noindex` rule on the ayah page itself. At most 6,236 URLs per language.
 */
export async function tafseerSitemap(
  languageCode: string,
  surahs: Pick<SurahSummary, "slug">[],
  loadTafseer: (slug: string, languageCode: string) => Promise<Tafseer[]>,
): Promise<MetadataRoute.Sitemap> {
  const perSurah = await Promise.all(
    surahs.map(async ({ slug }) => {
      const entries = await loadTafseer(slug, languageCode);
      const ayahNumbers = new Set(entries.filter((e) => e.languageCode === languageCode).map((e) => e.ayahNumber));
      return [...ayahNumbers]
        .sort((a, b) => a - b)
        .map((ayahNumber) => ({
          url: absoluteUrl(withLocale(languageCode, routes.ayah(slug, ayahNumber))),
          changeFrequency: "monthly" as const,
          priority: 0.5,
        }));
    }),
  );
  return perSurah.flat();
}

/** Where each tafseer sitemap is served; robots.txt lists them all. */
export const tafseerSitemapPath = (languageCode: string) => `/tafseer/sitemap/${languageCode}.xml`;
