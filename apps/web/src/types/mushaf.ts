/**
 * A printed mushaf, page by page, line by line (openspec/changes/add-mushaf-page-view).
 * Built once by `pnpm data:mushaf` into public/quran/mushaf/{mushaf}/.
 */

export const MUSHAF_IDS = ["madani", "indopak"] as const;
export type MushafId = (typeof MUSHAF_IDS)[number];

/**
 * One word as [surah, ayah, position, isAyahEnd (0/1), glyphOrText].
 * Madani: glyph code(s) for that page's font. IndoPak: the published IndoPak
 * text. A tuple, not an object: pages hold ~150 words, and the keys would
 * double the file size.
 */
export type MushafWord = [surah: number, ayah: number, position: number, isAyahEnd: 0 | 1, glyph: string];

export type MushafLine =
  | { line: number; type: "surah-name"; surah: number }
  | { line: number; type: "basmalah" }
  | { line: number; type: "text"; words: MushafWord[] };

export interface MushafPage {
  mushaf: MushafId;
  page: number;
  lines: MushafLine[];
}

export interface MushafIndex {
  mushaf: MushafId;
  pageCount: number;
  linesPerPage: number;
  /** surah number (as string key) → first page. */
  surahStart: Record<string, number>;
  /** "2:255" → page. */
  ayahPage: Record<string, number>;
  /** juz 1..30 → first page (index 0 is juz 1). */
  juzStart: number[];
  /** Bytes of all files a full offline download fetches (pages + fonts). */
  downloadBytes: number;
  source: string;
  fontSource: string;
}

export interface MushafSurahInfo {
  slug: string;
  nameArabic: string;
  name: string;
}

/** Everything one mushaf page shows (built on the server, rendered by MushafPageView). */
export interface MushafPageData {
  mushaf: MushafId;
  page: number;
  pageCount: number;
  linesPerPage: number;
  juz: number;
  lines: MushafLine[];
  surahs: Record<number, MushafSurahInfo>;
  /** Basmalah as published in this mushaf's script (Al-Fatihah 1:1). */
  basmalah: string;
  /** "2:255" → the ayah in our Uthmani text: read by screen readers and copied to the clipboard. */
  ayahTexts: Record<string, string>;
  source: string;
}
