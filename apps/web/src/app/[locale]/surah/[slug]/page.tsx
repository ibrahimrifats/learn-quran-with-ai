import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { ReaderScreen } from "@/components/reader/reader-screen";
import { services } from "@/data/services";

/**
 * Surah pages are the busiest pages, so they are built to be cached:
 *
 * - No cookies and no query string are read here, so one URL is one HTML
 *   page for every visitor. Next.js caches it, and a CDN in front can serve
 *   it to millions without touching the server. Reader settings are applied
 *   in the browser (CSS before paint), a non-default translation is fetched
 *   from the CDN, and ?mode=ai is read after load.
 * - The most-read surahs are prerendered at build time. Every other surah is
 *   built on its first visit and cached from then on (ISR).
 */
const PRERENDERED_SURAH_SLUGS = ["al-fatihah", "al-baqarah", "ya-sin", "al-kahf", "ar-rahman", "al-mulk", "al-ikhlas"];

export async function generateStaticParams() {
  const surahs = await services.surahs.list("en");
  const known = new Set(surahs.map((surah) => surah.slug));
  return PRERENDERED_SURAH_SLUGS.filter((slug) => known.has(slug)).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/surah/[slug]">): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const surah = await services.surahs.findBySlug(slug, locale);
  return { title: surah?.nameTransliterated };
}

export default async function SurahReaderPage({ params }: PageProps<"/[locale]/surah/[slug]">) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);

  const [surah, surahList, tafseer, tafseerLanguages] = await Promise.all([
    services.scripture.getSurah(slug, locale),
    services.surahs.list(locale),
    services.tafseer.forSurah(slug, locale),
    services.tafseer.availableLanguages(),
  ]);

  if (!surah) notFound();

  const position = surahList.findIndex((item) => item.number === surah.number);

  return (
    <ReaderScreen
      surah={surah}
      tafseer={tafseer}
      otherTafseerLanguages={tafseerLanguages.filter((code) => code !== locale)}
      previousSlug={surahList[position - 1]?.slug ?? null}
      nextSlug={surahList[position + 1]?.slug ?? null}
      // Only the fields the sidebar shows: keeps every page's payload small.
      surahList={surahList.map(({ number, slug: surahSlug, nameTransliterated }) => ({
        number,
        slug: surahSlug,
        nameTransliterated,
      }))}
    />
  );
}
