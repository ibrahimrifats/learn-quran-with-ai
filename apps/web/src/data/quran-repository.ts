import { getSurahIndex } from "@/lib/quran-data/surah-index";
import {
  formatTranslationName,
  getDefaultTranslationId,
  getSurahAyat,
  getSurahNames,
} from "@/lib/quran-data/translation-loader";
import type { Language } from "@/types/language";
import type { SurahDetail, SurahSummary, Tafseer } from "@/types/quran";

import { MOCK_LANGUAGES } from "./mock/languages";
import { MOCK_TAFSEER_BY_SURAH } from "./mock/tafseer";

/**
 * Every page reads Quran data through this contract, so a page never knows
 * whether data comes from files, a CDN or a database.
 */
export interface QuranRepository {
  /** `nameTranslated` is in `languageCode` where available, else English. */
  getSurahList: (languageCode: string) => Promise<SurahSummary[]>;
  /** Arabic text plus the default translation for `languageCode`. */
  getSurahBySlug: (slug: string, languageCode: string) => Promise<SurahDetail | null>;
  getLanguages: () => Promise<Language[]>;
  getSurahTafseer: (slug: string, languageCode: string) => Promise<Tafseer[]>;
  getAyahTafseer: (slug: string, ayahNumber: number, languageCode: string) => Promise<Tafseer | null>;
}

function findTafseer(slug: string, languageCode: string) {
  return (MOCK_TAFSEER_BY_SURAH[slug] ?? []).filter((entry) => entry.languageCode === languageCode);
}

async function getSurahList(languageCode: string): Promise<SurahSummary[]> {
  const [surahs, names] = await Promise.all([getSurahIndex(), getSurahNames(languageCode)]);
  if (!names) return surahs;

  return surahs.map((surah) => ({
    ...surah,
    nameTranslated: names[surah.number] ?? surah.nameTranslated,
  }));
}

async function getSurahBySlug(slug: string, languageCode: string): Promise<SurahDetail | null> {
  const summary = (await getSurahList(languageCode)).find((surah) => surah.slug === slug);
  if (!summary) return null;

  const requestedId = await getDefaultTranslationId(languageCode);
  const { ayat, translationId } = await getSurahAyat(summary.number, requestedId);

  return {
    ...summary,
    titleArabic: `سورة ${summary.nameArabic}`,
    translationSource: `${formatTranslationName(translationId)} · QuranEnc.com`,
    ayat,
  };
}

/**
 * Surah index: Supabase `surahs` table (built-in list as fallback).
 * Surah text, translations and names: per-surah JSON from Supabase Storage
 * when QURAN_DATA_BASE_URL is set, else public/quran on disk.
 * Languages stay in code (they define the URL routes); tafseer is still mock.
 */
export const quranRepository: QuranRepository = {
  getSurahList,

  getSurahBySlug,

  getLanguages: async () => MOCK_LANGUAGES,

  getSurahTafseer: async (slug, languageCode) => findTafseer(slug, languageCode),

  getAyahTafseer: async (slug, ayahNumber, languageCode) =>
    findTafseer(slug, languageCode).find((entry) => entry.ayahNumber === ayahNumber) ?? null,
};
