import "server-only";

import { services } from "@/data/services";
import { getArabicSurah } from "@/lib/quran-data/translation-loader";
import type { MushafId, MushafPage, MushafPageData } from "@/types/mushaf";

import { juzOfPage } from "./page-flip";

/** The basmalah as this mushaf prints it: Al-Fatihah 1:1 in its own script, never retyped. */
async function basmalahFor(mushaf: MushafId) {
  if (mushaf === "madani") return (await getArabicSurah(1)).ayat[0]?.text ?? "";

  const opening = await services.mushaf.getPage("indopak", 1);
  const words = opening?.lines.flatMap((line) => (line.type === "text" ? line.words : [])) ?? [];
  return words
    .filter(([surah, ayah, , isEnd]) => surah === 1 && ayah === 1 && !isEnd)
    .map((word) => word[4])
    .join(" ");
}

function ayatOn(page: MushafPage) {
  const keys = new Set<string>();
  for (const line of page.lines) {
    if (line.type === "text") for (const [surah, ayah] of line.words) keys.add(`${surah}:${ayah}`);
  }
  return [...keys];
}

/**
 * Everything one mushaf page shows, read from static files (cached). Null
 * when the page or its data does not exist. Same result for every visitor,
 * so the page stays static (INVARIANT 6).
 */
export async function loadMushafPage(mushaf: MushafId, pageNumber: number, locale: string): Promise<MushafPageData | null> {
  const [page, index, surahList, basmalah] = await Promise.all([
    services.mushaf.getPage(mushaf, pageNumber),
    services.mushaf.getIndex(mushaf),
    services.surahs.list(locale),
    basmalahFor(mushaf),
  ]);
  if (!page || !index) return null;

  const keys = ayatOn(page);
  const surahNumbers = [...new Set(keys.map((key) => Number(key.split(":")[0])))];
  for (const line of page.lines) if (line.type === "surah-name") surahNumbers.push(line.surah);

  const arabic = new Map(await Promise.all(surahNumbers.map(async (number) => [number, await getArabicSurah(number)] as const)));
  const ayahTexts: Record<string, string> = {};
  for (const key of keys) {
    const [surah, ayah] = key.split(":").map(Number);
    const text = arabic.get(surah)?.ayat.find((item) => item.ayah === ayah)?.text;
    if (text) ayahTexts[key] = text;
  }

  const surahs: MushafPageData["surahs"] = {};
  for (const number of surahNumbers) {
    const surah = surahList.find((item) => item.number === number);
    if (surah) surahs[number] = { slug: surah.slug, nameArabic: surah.nameArabic, name: surah.nameTransliterated };
  }

  return {
    mushaf,
    page: pageNumber,
    pageCount: index.pageCount,
    linesPerPage: index.linesPerPage,
    juz: juzOfPage(index.juzStart, pageNumber),
    lines: page.lines,
    surahs,
    basmalah,
    ayahTexts,
    source: `${index.source}. ${index.fontSource}.`,
  };
}
