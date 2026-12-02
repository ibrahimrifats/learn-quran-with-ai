import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { AyahTafseerScreen } from "@/components/tafseer/ayah-tafseer-screen";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { withLocale } from "@/lib/locale-path";

const META_DESCRIPTION_LENGTH = 160;

async function loadAyah(slug: string, ayahParam: string, locale: string) {
  const ayahNumber = Number(ayahParam);
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1) return null;

  const surah = await services.scripture.getSurah(slug, locale);
  const ayah = surah?.ayat.find((item) => item.number === ayahNumber);
  if (!surah || !ayah) return null;

  const [tafseer, tafseerLanguages] = await Promise.all([
    services.tafseer.forAyah(slug, ayahNumber, locale),
    services.tafseer.availableLanguages(),
  ]);

  return { surah, ayah, tafseer, otherTafseerLanguages: tafseerLanguages.filter((code) => code !== locale) };
}

function truncate(value: string, length: number) {
  return value.length <= length ? value : `${value.slice(0, length - 1).trimEnd()}…`;
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/surah/[slug]/[ayah]">): Promise<Metadata> {
  const [{ slug, ayah: ayahParam }, locale] = await Promise.all([params, getLocale()]);
  const data = await loadAyah(slug, ayahParam, locale);
  if (!data) return {};

  const { surah, ayah, tafseer } = data;
  const reference = `${surah.number}:${ayah.number}`;
  const description = [ayah.translation, tafseer?.paragraphs[0]].filter(Boolean).join(" ");

  return {
    title: (await getServerUiText()).tafseer.pageTitle(surah.nameTransliterated, reference),
    description: truncate(description, META_DESCRIPTION_LENGTH),
    alternates: { canonical: withLocale(locale, routes.ayah(surah.slug, ayah.number)) },
  };
}

export default async function AyahTafseerPage({ params }: PageProps<"/[locale]/surah/[slug]/[ayah]">) {
  const [{ slug, ayah: ayahParam }, locale] = await Promise.all([params, getLocale()]);
  const data = await loadAyah(slug, ayahParam, locale);

  if (!data) notFound();

  return (
    <AyahTafseerScreen
      surah={data.surah}
      ayah={data.ayah}
      tafseer={data.tafseer}
      otherTafseerLanguages={data.otherTafseerLanguages}
    />
  );
}
