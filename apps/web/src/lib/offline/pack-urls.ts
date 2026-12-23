import { ayahAudioUrl } from "@/config/recitation";
import { routes } from "@/config/site-navigation";
import { withLocale } from "@/lib/locale-path";

/** One surah as the offline index lists it. */
export interface OfflineSurah {
  number: number;
  /** Transliterated name, for lists such as the audio downloads. */
  name: string;
  slug: string;
  ayahCount: number;
}

/**
 * The pages a reader needs to read the whole Quran offline in their
 * language: home, the surah list and all 114 surah pages. Each surah page
 * already holds the Arabic and the language's default translation.
 */
export function quranPageUrls(locale: string, surahs: OfflineSurah[]) {
  return [withLocale(locale, routes.home), withLocale(locale, routes.surahList), ...surahPageUrls(locale, surahs)];
}

export function surahPageUrls(locale: string, surahs: OfflineSurah[]) {
  return surahs.map((surah) => withLocale(locale, routes.surah(surah.slug)));
}

/** The chosen translation's files, when it is not the page's default. */
export function translationUrls(dataBaseUrl: string, translationId: string, surahs: OfflineSurah[]) {
  return surahs.map((surah) => `${dataBaseUrl}/translations/${translationId}/${surah.number}.json`);
}

/** One request per surah: the reader's tafseer sheet asks for exactly these. */
export function tafseerUrls(locale: string, surahs: OfflineSurah[]) {
  return surahs.map((surah) => tafseerSurahUrl(locale, surah.slug));
}

export function tafseerSurahUrl(locale: string, slug: string) {
  return `/api/tafseer/${locale}/${encodeURIComponent(slug)}`;
}

/** Every tafseer a reader can choose. */
export const TAFSEER_SOURCES_URL = "/api/tafseer/sources";

export function tafseerSourceSurahUrl(sourceId: string, slug: string) {
  return `${TAFSEER_SOURCES_URL}/${sourceId}/${encodeURIComponent(slug)}`;
}

/** Word timings are tiny and make the downloaded audio highlight words offline. */
export function audioUrls(dataBaseUrl: string, surah: OfflineSurah) {
  return [
    `${dataBaseUrl}/timings/${surah.number}.json`,
    ...Array.from({ length: surah.ayahCount }, (_, index) => ayahAudioUrl(surah.number, index + 1)),
  ];
}
