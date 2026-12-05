import { normalizeSearchText } from "@/lib/surah-filters";
import type { SurahSummary } from "@/types/quran";

import { juzRange, type JuzRange } from "./juz";
import type { ParsedQuery } from "./parse-query";

export interface SearchResults {
  /** Every matching surah, best first. */
  surahs: SurahSummary[];
  juz: JuzRange[];
  /** A valid "surah:ayah" reference. */
  ayah: { surah: SurahSummary; ayah: number } | null;
  /** A bare number also suggests that surah's first ayah ("Go to ayah"). */
  firstAyahOf: SurahSummary | null;
}

export const NO_RESULTS: SearchResults = { surahs: [], juz: [], ayah: null, firstAyahOf: null };

export function countResults(results: SearchResults) {
  return results.surahs.length + results.juz.length + (results.ayah ? 1 : 0) + (results.firstAyahOf ? 1 : 0);
}

interface SearchContext {
  /** Surahs in order, so surah n is at index n - 1. */
  surahs: SurahSummary[];
  /** From buildSearchIndex: normalised name, meaning, number and Arabic name per surah. */
  index: Map<number, string>;
}

/**
 * Runs one query over the 114 surahs and the 30 juz: O(144) string checks
 * and no allocation beyond the result, fast enough for every keystroke.
 */
export function searchQuran(query: ParsedQuery, { surahs, index }: SearchContext): SearchResults {
  const surahAt = (number: number) => surahs[number - 1];
  const ayahCount = (number: number) => surahAt(number)?.ayahCount;

  switch (query.kind) {
    case "empty":
      return NO_RESULTS;

    case "ayah": {
      const surah = surahAt(query.surah);
      if (!surah) return NO_RESULTS;
      const valid = query.ayah >= 1 && query.ayah <= surah.ayahCount;
      return { ...NO_RESULTS, surahs: [surah], ayah: valid ? { surah, ayah: query.ayah } : null };
    }

    case "number": {
      const surah = surahAt(query.value) ?? null;
      const juz = juzRange(query.value, ayahCount);
      return { surahs: surah ? [surah] : [], juz: juz ? [juz] : [], ayah: null, firstAyahOf: surah };
    }

    case "juz": {
      const juz = juzRange(query.value, ayahCount);
      return { ...NO_RESULTS, juz: juz ? [juz] : [] };
    }

    case "text": {
      const { normalized } = query;
      const matches = surahs.filter((surah) => index.get(surah.number)?.includes(normalized));
      // Names that start with the query come first ("al-mu" → Al-Mu'minun
      // before An-Nur); Array.sort is stable, so ties keep surah order.
      const startsWith = (surah: SurahSummary) =>
        normalizeSearchText(surah.nameTransliterated).startsWith(normalized) ? 0 : 1;
      return { ...NO_RESULTS, surahs: matches.sort((a, b) => startsWith(a) - startsWith(b)) };
    }
  }
}

/**
 * Where the query appears in a label, ignoring case and punctuation, as
 * [start, end) indexes into the label itself, so "almu" marks "Al-Mu" in
 * "Al-Mu'minun". Null when it doesn't appear.
 */
export function findMatch(label: string, normalizedQuery: string): [number, number] | null {
  if (!normalizedQuery) return null;

  let normalized = "";
  const sourceIndex: number[] = [];
  for (let i = 0; i < label.length; i += 1) {
    const kept = normalizeSearchText(label[i] ?? "");
    for (const char of kept) {
      normalized += char;
      sourceIndex.push(i);
    }
  }

  const at = normalized.indexOf(normalizedQuery);
  if (at < 0) return null;
  const last = sourceIndex[at + normalizedQuery.length - 1];
  const first = sourceIndex[at];
  return first === undefined || last === undefined ? null : [first, last + 1];
}
