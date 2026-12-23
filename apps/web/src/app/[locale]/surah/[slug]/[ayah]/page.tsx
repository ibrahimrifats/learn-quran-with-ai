import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { JsonLd } from "@/components/seo/json-ld";
import { AyahTafseerScreen } from "@/components/tafseer/ayah-tafseer-screen";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { withLocale } from "@/lib/locale-path";
import { stripFootnoteMarkers } from "@/lib/quran-data/translation-format";
import { breadcrumbs, graph } from "@/lib/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { absoluteUrl } from "@/lib/seo/site-config";

async function loadAyah(slug: string, ayahParam: string, locale: string) {
  const ayahNumber = Number(ayahParam);
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1) return null;

  // Independent cached reads: start them together instead of one after another.
  const [surah, tafseer, tafseerLanguages] = await Promise.all([
    services.scripture.getSurah(slug, locale),
    services.tafseer.forAyah(slug, ayahNumber, locale),
    services.tafseer.availableLanguages(),
  ]);
  const ayah = surah?.ayat.find((item) => item.number === ayahNumber);
  if (!surah || !ayah) return null;

  return { surah, ayah, tafseer, otherTafseerLanguages: tafseerLanguages.filter((code) => code !== locale) };
}

/**
 * Languages whose own tafseer (not the English fallback) covers this ayah.
 * Only those versions are indexed: an ayah page without tafseer is one line
 * of the surah page, and 350,000 such thin pages would hurt the whole site.
 */
async function localesWithTafseer(slug: string, ayahNumber: number) {
  const [surah, languages] = await Promise.all([services.surahs.findBySlug(slug, "en"), services.tafseer.availableLanguages()]);
  if (!surah) return [];
  // Coverage is cached per language for the whole Quran, not asked again for every page.
  const coverages = await Promise.all(languages.map((code) => services.tafseer.coverage(code)));
  return coverages
    .filter(({ surahs }) => surahs[surah.number]?.some(([from, to]) => from <= ayahNumber && ayahNumber <= to))
    .map(({ languageCode }) => languageCode);
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/surah/[slug]/[ayah]">): Promise<Metadata> {
  const [{ slug, ayah: ayahParam }, locale] = await Promise.all([params, getLocale()]);
  const [data, indexedLocales, text] = await Promise.all([
    loadAyah(slug, ayahParam, locale),
    localesWithTafseer(slug, Number(ayahParam)),
    getServerUiText(),
  ]);
  if (!data) return {};

  const { surah, ayah, tafseer } = data;
  const reference = `${surah.number}:${ayah.number}`;
  const description = [stripFootnoteMarkers(ayah.translation), tafseer?.paragraphs[0]].filter(Boolean).join(" ");

  return buildPageMetadata({
    locale,
    path: routes.ayah(surah.slug, ayah.number),
    title: text.tafseer.pageTitle(surah.nameTransliterated, reference),
    description,
    locales: indexedLocales,
    index: indexedLocales.includes(locale),
  });
}

export default async function AyahTafseerPage({ params }: PageProps<"/[locale]/surah/[slug]/[ayah]">) {
  const [{ slug, ayah: ayahParam }, locale] = await Promise.all([params, getLocale()]);
  const [data, text] = await Promise.all([loadAyah(slug, ayahParam, locale), getServerUiText()]);

  if (!data) notFound();

  const { surah, ayah } = data;
  const trail = breadcrumbs([
    { name: text.nav.home, url: absoluteUrl(withLocale(locale, routes.home)) },
    { name: surah.nameTransliterated, url: absoluteUrl(withLocale(locale, routes.surah(surah.slug))) },
    {
      name: text.tafseer.ayahHeading(surah.nameTransliterated, `${surah.number}:${ayah.number}`),
      url: absoluteUrl(withLocale(locale, routes.ayah(surah.slug, ayah.number))),
    },
  ]);

  return (
    <>
      <JsonLd data={graph(trail)} />
      <AyahTafseerScreen
        surah={surah}
        ayah={ayah}
        tafseer={data.tafseer}
        otherTafseerLanguages={data.otherTafseerLanguages}
      />
    </>
  );
}
