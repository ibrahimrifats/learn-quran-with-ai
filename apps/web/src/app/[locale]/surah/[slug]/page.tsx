import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { ReaderScreen } from "@/components/reader/reader-screen";
import { quranRepository } from "@/data/quran-repository";
import { isReaderMode } from "@/lib/reader/reader-types";

const DEFAULT_LANGUAGE_CODE = "en";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/surah/[slug]">): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  // The title only needs the summary, not the full text and translation.
  const surahList = await quranRepository.getSurahList(locale);

  return { title: surahList.find((surah) => surah.slug === slug)?.nameTransliterated };
}

export default async function SurahReaderPage({ params, searchParams }: PageProps<"/[locale]/surah/[slug]">) {
  const [{ slug }, { mode }, locale] = await Promise.all([params, searchParams, getLocale()]);

  const [surah, surahList, tafseer] = await Promise.all([
    quranRepository.getSurahBySlug(slug, locale),
    quranRepository.getSurahList(locale),
    quranRepository.getSurahTafseer(slug, DEFAULT_LANGUAGE_CODE),
  ]);

  if (!surah) notFound();

  const position = surahList.findIndex((item) => item.number === surah.number);

  return (
    <ReaderScreen
      surah={surah}
      tafseer={tafseer}
      previousSlug={surahList[position - 1]?.slug ?? null}
      nextSlug={surahList[position + 1]?.slug ?? null}
      initialMode={isReaderMode(mode) ? mode : "read"}
    />
  );
}
