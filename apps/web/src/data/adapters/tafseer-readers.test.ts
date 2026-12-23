import { describe, expect, it } from "vitest";

import type { SurahCatalog, TafseerSourceInfo } from "../ports/quran-ports";

import { NoTafseerReader, SourcedTafseerReader, type TafseerEntry } from "./tafseer-readers";

const surahs: SurahCatalog = {
  list: async () => [],
  findBySlug: async (slug) =>
    slug === "al-fatihah"
      ? { number: 1, slug, nameTransliterated: "Al-Fatihah", nameTranslated: "", nameArabic: "", ayahCount: 7, juz: 1, revelationPlace: "meccan" }
      : null,
};

const english: TafseerEntry = { sourceName: "Test", sourceDescription: null, languageCode: "en", ayahFrom: 6, ayahTo: 7, paragraphs: ["Guide us…"] };

const noLanguages = async () => [];
const noCoverage = async (languageCode: string) => ({ languageCode, surahs: {}, bytes: {} });

const noSources = { list: async () => [], surah: async () => [] };
const listed: TafseerSourceInfo = { id: "en_test", name: "Test", languageCode: "en", description: null, sourceUrl: null };

describe("SourcedTafseerReader", () => {
  it("lists the languages its source has", async () => {
    const reader = new SourcedTafseerReader(surahs, async () => [], async () => ["bn"], noCoverage, noSources);
    expect(await reader.availableLanguages()).toEqual(["bn"]);
  });

  it("returns a range entry for every ayah it covers", async () => {
    const reader = new SourcedTafseerReader(surahs, async () => [english], noLanguages, noCoverage, noSources);
    expect((await reader.forSurah("al-fatihah", "en")).map((entry) => entry.ayahNumber)).toEqual([6, 7]);
    expect((await reader.forAyah("al-fatihah", 7, "en"))?.paragraphs).toEqual(["Guide us…"]);
  });

  it("falls back to English when the language has no tafseer", async () => {
    const reader = new SourcedTafseerReader(surahs, async (_surah, code) => (code === "en" ? [english] : []), noLanguages, noCoverage, noSources);
    expect(await reader.forAyah("al-fatihah", 6, "bn")).not.toBeNull();
  });

  it("returns nothing for an unknown surah or an uncovered ayah", async () => {
    const reader = new SourcedTafseerReader(surahs, async () => [english], noLanguages, noCoverage, noSources);
    expect(await reader.forSurah("nope", "en")).toEqual([]);
    expect(await reader.forAyah("al-fatihah", 1, "en")).toBeNull();
  });
});

describe("a chosen tafseer", () => {
  const asked: string[] = [];
  const reader = new SourcedTafseerReader(surahs, async () => [], noLanguages, noCoverage, {
    list: async () => [listed],
    surah: async (surah, sourceId) => {
      asked.push(`${sourceId}/${surah}`);
      return [english];
    },
  });

  it("gives that source's text for every ayah it covers", async () => {
    expect((await reader.forSurahFromSource("al-fatihah", "en_test"))?.map((entry) => entry.ayahNumber)).toEqual([6, 7]);
  });

  it("never asks the database about a source that is not listed, or an unknown surah", async () => {
    asked.length = 0;
    expect(await reader.forSurahFromSource("al-fatihah", "made_up")).toBeNull();
    expect(await reader.forSurahFromSource("nope", "en_test")).toBeNull();
    expect(asked).toEqual([]);
  });
});

describe("NoTafseerReader", () => {
  it("is always empty, so every ayah shows 'coming soon'", async () => {
    const reader = new NoTafseerReader();
    expect(await reader.forSurah()).toEqual([]);
    expect(await reader.forAyah()).toBeNull();
    expect(await reader.availableLanguages()).toEqual([]);
    expect(await reader.sources()).toEqual([]);
  });
});
