import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ReaderScreen } from "@/components/reader/reader-screen";
import { quranRepository } from "@/data/quran-repository";
import { isReaderMode } from "@/lib/reader/reader-types";

const DEFAULT_LANGUAGE_CODE = "en";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/surah/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const surah = await quranRepository.getSurahBySlug(slug);

  return { title: surah?.nameTransliterated };
}

export default async function SurahReaderPage({ params, searchParams }: PageProps<"/[locale]/surah/[slug]">) {
  const { slug } = await params;
  const { mode } = await searchParams;

  const [surah, surahList, tafseer] = await Promise.all([
    quranRepository.getSurahBySlug(slug),
    quranRepository.getSurahList(),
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
