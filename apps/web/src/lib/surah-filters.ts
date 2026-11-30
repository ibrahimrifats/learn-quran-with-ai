import type { RevelationPlace, SurahSummary } from "@/types/quran";

export type RevelationFilter = "all" | RevelationPlace;

const NON_SEARCHABLE_CHARACTERS = /[^a-z0-9؀-ۿ]/g;

export function normalizeSearchText(value: string | number) {
  return String(value).toLowerCase().replace(NON_SEARCHABLE_CHARACTERS, "");
}

/**
 * The searchable text is built once per surah list instead of on every
 * keystroke, so typing stays O(n) string checks with no extra allocation.
 */
export function buildSearchIndex(surahs: SurahSummary[]) {
  return new Map(
    surahs.map((surah) => [
      surah.number,
      normalizeSearchText(
        `${surah.nameTransliterated}${surah.nameTranslated}${surah.number}${surah.nameArabic}`,
      ),
    ]),
  );
}

interface FilterOptions {
  query: string;
  revelation: RevelationFilter;
  searchIndex: Map<number, string>;
}

export function filterSurahs(surahs: SurahSummary[], { query, revelation, searchIndex }: FilterOptions) {
  const normalizedQuery = normalizeSearchText(query);

  return surahs.filter((surah) => {
    const matchesRevelation = revelation === "all" || surah.revelationPlace === revelation;
    if (!matchesRevelation) return false;

    if (!normalizedQuery) return true;

    return searchIndex.get(surah.number)?.includes(normalizedQuery) ?? false;
  });
}

export function countByRevelation(surahs: SurahSummary[]) {
  const medinan = surahs.filter((surah) => surah.revelationPlace === "medinan").length;

  return { all: surahs.length, meccan: surahs.length - medinan, medinan };
}
