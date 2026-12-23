/** Turns quran.com's "page and line of each word" into the lines of each page. Pure: no I/O. */
import type { MushafLine } from "../../src/types/mushaf.ts";

export const TEXT_LINE = 0;
export const SURAH_LINE = 1;
export const BASMALA_LINE = 2;
export const LINES_PER_PAGE = 15;
/** Pages 1 and 2 are the ornamented opening: a few centred lines, not 15. */
const OPENING_PAGES = 2;
/** Al-Fatihah's basmala is its first ayah, and At-Tawbah has none. */
const NO_BASMALA = new Set([1, 9]);

/** One token of arabic/{surah}.json: `word` is its 1-based place when the ayah is split on spaces. */
export interface PlacedToken {
  surah: number;
  ayah: number;
  word: number;
  page: number;
  line: number;
}

/** A token quran.com gives no line (a sign such as ۞, or the second half of a word it writes as one) joins its neighbour. */
export function fillLines<T>(places: readonly (T | null)[]): T[] | null {
  const filled = [...places];
  for (let i = 1; i < filled.length; i++) filled[i] ??= filled[i - 1];
  for (let i = filled.length - 2; i >= 0; i--) filled[i] ??= filled[i + 1];
  return filled.every((place) => place !== null) ? (filled as T[]) : null;
}

/** `tokens` in reading order. Throws unless every line of every page is explained. */
export function buildPageLines(tokens: readonly PlacedToken[], pageCount: number): MushafLine[][] {
  const text = new Map<number, MushafLine>();
  const slot = (page: number, line: number) => (page - 1) * LINES_PER_PAGE + line - 1;
  let previous = -1;

  for (const { surah, ayah, word, page, line } of tokens) {
    const at = slot(page, line);
    if (at < previous) throw new Error(`${surah}:${ayah} word ${word} goes back a line`);
    previous = at;
    const existing = text.get(at);
    if (existing) existing.splice(4, 3, surah, ayah, word);
    else text.set(at, [TEXT_LINE, surah, ayah, word, surah, ayah, word]);
  }

  // Lines with no words are the surah banners and basmalas before an ayah 1.
  // They can end one page while the surah's text starts the next.
  const pages: MushafLine[][] = Array.from({ length: pageCount }, () => []);
  let blank: number[] = [];
  for (let at = 0; at < pageCount * LINES_PER_PAGE; at++) {
    const page = Math.floor(at / LINES_PER_PAGE) + 1;
    const line = text.get(at);
    if (!line) {
      blank.push(at);
      continue;
    }
    const [, surah, ayah, word] = line;
    const startsSurah = ayah === 1 && word === 1;
    const headings: MushafLine[] = !startsSurah
      ? []
      : NO_BASMALA.has(surah)
        ? [[SURAH_LINE, surah]]
        : [[SURAH_LINE, surah], [BASMALA_LINE, surah]];

    if (page <= OPENING_PAGES) {
      pages[page - 1].push(...headings);
    } else {
      if (blank.length !== headings.length) {
        throw new Error(`Page ${page}: ${blank.length} blank lines before ${surah}:${ayah}, expected ${headings.length}`);
      }
      headings.forEach((heading, i) => pages[Math.floor(blank[i] / LINES_PER_PAGE)].push(heading));
    }
    blank = [];
    pages[page - 1].push(line);
  }
  if (blank.length > 0) throw new Error(`${blank.length} blank lines after the last ayah`);
  return pages;
}
