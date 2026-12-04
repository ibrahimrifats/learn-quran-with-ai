import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { ReaderScreen } from "@/components/reader/reader-screen";
import { JsonLd } from "@/components/seo/json-ld";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { withLocale } from "@/lib/locale-path";
import { breadcrumbs, graph } from "@/lib/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { absoluteUrl } from "@/lib/seo/site-config";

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
  const [surah, text] = await Promise.all([services.surahs.findBySlug(slug, locale), getServerUiText()]);
  if (!surah) return {};

  return buildPageMetadata({
    locale,
    path: routes.surah(surah.slug),
    title: text.seo.surahTitle(surah.nameTransliterated, surah.nameTranslated),
    description: text.seo.surahDescription(
      surah.nameTransliterated,
      surah.nameTranslated,
      surah.ayahCount,
      text.surahs.filters[surah.revelationPlace],
    ),
  });
}

export default async function SurahReaderPage({ params }: PageProps<"/[locale]/surah/[slug]">) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);

  // Tafseer is not loaded here: the reader fetches it when the tafseer sheet
  // first opens, which keeps long surahs' pages small.
  const [surah, surahList, tafseerLanguages, text] = await Promise.all([
    services.scripture.getSurah(slug, locale),
    services.surahs.list(locale),
    services.tafseer.availableLanguages(),
    getServerUiText(),
  ]);

  if (!surah) notFound();

  const position = surahList.findIndex((item) => item.number === surah.number);

  const trail = breadcrumbs([
    { name: text.nav.home, url: absoluteUrl(withLocale(locale, routes.home)) },
    { name: text.surahs.title, url: absoluteUrl(withLocale(locale, routes.surahList)) },
    { name: surah.nameTransliterated, url: absoluteUrl(withLocale(locale, routes.surah(surah.slug))) },
  ]);

  return (
    <AppShell current="home" variant="reader">
      <JsonLd data={graph(trail)} />
      <ReaderScreen
        surah={surah}
        otherTafseerLanguages={tafseerLanguages.filter((code) => code !== locale)}
        previousSlug={surahList[position - 1]?.slug ?? null}
        nextSlug={surahList[position + 1]?.slug ?? null}
        // The sidebar shows name, Arabic name, ayah count and place, and searches by meaning.
        surahList={surahList}
      />
    </AppShell>
  );
}
