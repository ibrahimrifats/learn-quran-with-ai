/**
 * public/quran/mushaf/{edition}.json (scripts/build-mushaf-pages.ts): where
 * each page of a printed mushaf begins, so plans can count in pages. Data only:
 * the reader keeps drawing ayat from the Quran text, never from this file.
 */
export interface MushafPagesFile {
  /** e.g. "madani-604" */
  edition: string;
  pageCount: number;
  source: { name: string; api: string; retrievedAt: string };
  /** ayahPages[surah - 1][ayah - 1] = the page that ayah starts on. */
  ayahPages: number[][];
  /** pageStarts[page - 1] = [surah, ayah] of the first ayah that starts on that page. */
  pageStarts: [number, number][];
  /** First page of each of the 30 juz. */
  juzStartPages: number[];
  /** First page of each of the 60 hizb. */
  hizbStartPages: number[];
}

/**
 * One printed line, as numbers to keep the file small:
 * - `[0, surah, ayah, word, surah, ayah, word]`: text, from one word to
 *   another, both included. `word` counts from 1 in that ayah's text
 *   (arabic/{surah}.json) split on spaces.
 * - `[1, surah]`: the surah banner.
 * - `[2, surah]`: the basmala.
 */
export type MushafLine = number[];

/**
 * public/quran/mushaf/{edition}-lines.json (scripts/build-mushaf-lines.ts):
 * the lines of each printed page. Positions only: the words themselves always
 * come from the Quran text (INVARIANTS #1).
 */
export interface MushafLinesFile {
  edition: string;
  source: { name: string; api: string; retrievedAt: string };
  /** pages[page - 1] = its lines from top to bottom: 15, or fewer on the opening pages 1 and 2. */
  pages: MushafLine[][];
}
