import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { ReaderScreen } from "@/components/reader/reader-screen";
import { services } from "@/data/services";
import { READER_SETTINGS_COOKIE, parseReaderSettings } from "@/lib/reader/reader-settings";
import { isReaderMode } from "@/lib/reader/reader-types";
import { buildTranslationOptions } from "@/lib/reader/translation-options";


export async function generateMetadata({
  params,
}: PageProps<"/[locale]/surah/[slug]">): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  // The title only needs the summary, not the full text and translation.
  const surahList = await services.surahs.list(locale);

  return { title: surahList.find((surah) => surah.slug === slug)?.nameTransliterated };
}

export default async function SurahReaderPage({ params, searchParams }: PageProps<"/[locale]/surah/[slug]">) {
  const [{ slug }, { mode }, locale, cookieStore] = await Promise.all([params, searchParams, getLocale(), cookies()]);

  // Read on the server so the first HTML already uses the reader's font size
  // and translation: nothing jumps after load (CLS).
  const settings = parseReaderSettings(cookieStore.get(READER_SETTINGS_COOKIE)?.value);

  const [surah, surahList, tafseer, translations, languages] = await Promise.all([
    services.scripture.getSurah(slug, locale, settings.translationId),
    services.surahs.list(locale),
    services.tafseer.forSurah(slug, locale),
    services.translations.list(),
    services.languages.list(),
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
      surahList={surahList}
      initialSettings={settings}
      translationOptions={buildTranslationOptions(translations, languages, locale)}
    />
  );
}
