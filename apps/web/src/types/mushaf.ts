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
