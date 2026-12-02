import { describe, expect, it } from "vitest";

import type { SurahCatalog, TranslationSource } from "../ports/quran-ports";
import type { SurahSummary } from "@/types/quran";

import { QuranScriptureReader } from "./quran-scripture-reader";
import { QuranSurahCatalog } from "./quran-surah-catalog";

/**
 * The adapters receive their data sources through the constructor, so these
 * tests run with tiny fakes: no files, network, Supabase or Next.js.
 * That is the practical payoff of dependency injection.
 */

const FATIHAH: SurahSummary = {
  number: 1,
  slug: "al-fatihah",
  nameTransliterated: "Al-Fatihah",
  nameTranslated: "The Opener",
  nameArabic: "الفاتحة",
  ayahCount: 7,
  juz: 1,
  revelationPlace: "meccan",
};

describe("QuranSurahCatalog", () => {
  const catalog = new QuranSurahCatalog({
    loadIndex: async () => [FATIHAH],
    loadNames: async (code) => (code === "bn" ? { 1: "সূচনা" } : null),
  });

  it("uses the translated meaning when the language has one", async () => {
    expect((await catalog.list("bn"))[0].nameTranslated).toBe("সূচনা");
  });

  it("keeps the English meaning when the language has none", async () => {
    expect((await catalog.list("aa"))[0].nameTranslated).toBe("The Opener");
  });

  it("returns null for an unknown slug instead of throwing", async () => {
    expect(await catalog.findBySlug("not-a-surah", "en")).toBeNull();
  });
});

describe("QuranScriptureReader", () => {
  const surahs: SurahCatalog = {
    list: async () => [FATIHAH],
    findBySlug: async (slug) => (slug === FATIHAH.slug ? FATIHAH : null),
  };

  const translations: TranslationSource = {
    defaultTranslationId: async (code) => (code === "bn" ? "bengali_rwwad" : "english_saheeh"),
    loadAyat: async (_surah, translationId) => ({
      translationId,
      ayat: [{ number: 1, textArabic: "بِسۡمِ ٱللَّهِ", translation: `text from ${translationId}` }],
    }),
    credit: (translationId) => `credit:${translationId}`,
    list: async () => [
      { id: "english_saheeh", languageCode: "en", sourceUrl: "", ayahCount: 6236 },
      { id: "english_rwwad", languageCode: "en", sourceUrl: "", ayahCount: 6236 },
      { id: "bengali_rwwad", languageCode: "bn", sourceUrl: "", ayahCount: 6236 },
    ],
  };

  const reader = new QuranScriptureReader(surahs, translations);

  it("combines the surah with the language's default translation", async () => {
    const surah = await reader.getSurah("al-fatihah", "bn");
    expect(surah?.ayat[0].translation).toBe("text from bengali_rwwad");
    expect(surah?.translationSource).toBe("credit:bengali_rwwad");
    expect(surah?.titleArabic).toBe("سورة الفاتحة");
  });

  it("returns null for an unknown slug", async () => {
    expect(await reader.getSurah("nope", "en")).toBeNull();
  });

  it("uses the reader's chosen translation, even from another language", async () => {
    const surah = await reader.getSurah("al-fatihah", "bn", "english_rwwad");
    expect(surah?.ayat[0].translation).toBe("text from english_rwwad");
  });

  it("ignores an unknown chosen translation and uses the language default", async () => {
    const surah = await reader.getSurah("al-fatihah", "bn", "removed_translation");
    expect(surah?.ayat[0].translation).toBe("text from bengali_rwwad");
  });
});
