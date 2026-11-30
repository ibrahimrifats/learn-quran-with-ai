import type { Language } from "@/types/language";
import type { SurahDetail, SurahSummary, Tafseer } from "@/types/quran";

import { MOCK_LANGUAGES } from "./mock/languages";
import { MOCK_SURAH_DETAILS } from "./mock/surah-details";
import { MOCK_SURAH_LIST } from "./mock/surah-list";
import { MOCK_TAFSEER_BY_SURAH } from "./mock/tafseer";

/**
 * Every page reads Quran data through this contract. Swap
 * `mockQuranRepository` for one backed by your server/DB and the UI keeps
 * working unchanged.
 */
export interface QuranRepository {
  getSurahList: () => Promise<SurahSummary[]>;
  getSurahBySlug: (slug: string) => Promise<SurahDetail | null>;
  getLanguages: () => Promise<Language[]>;
  getSurahTafseer: (slug: string, languageCode: string) => Promise<Tafseer[]>;
  getAyahTafseer: (slug: string, ayahNumber: number, languageCode: string) => Promise<Tafseer | null>;
}

function findTafseer(slug: string, languageCode: string) {
  return (MOCK_TAFSEER_BY_SURAH[slug] ?? []).filter((entry) => entry.languageCode === languageCode);
}

export const mockQuranRepository: QuranRepository = {
  getSurahList: async () => MOCK_SURAH_LIST,

  getSurahBySlug: async (slug) =>
    MOCK_SURAH_DETAILS.find((surah) => surah.slug === slug) ?? null,

  getLanguages: async () => MOCK_LANGUAGES,

  getSurahTafseer: async (slug, languageCode) => findTafseer(slug, languageCode),

  getAyahTafseer: async (slug, ayahNumber, languageCode) =>
    findTafseer(slug, languageCode).find((entry) => entry.ayahNumber === ayahNumber) ?? null,
};

export const quranRepository: QuranRepository = mockQuranRepository;
