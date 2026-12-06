/**
 * Turns the words of each printed page (with their line numbers, as
 * quran.com publishes them) into whole page lines: text lines plus the surah
 * name and basmalah lines the print has but the word data leaves as gaps.
 *
 * Pure and alias-free: `scripts/build-mushaf.ts` runs it under plain Node,
 * and the unit tests run it under Vitest.
 *
 * Quran text is never changed here (INVARIANT 1): words keep their published
 * glyphs or text and only get grouped by line.
 */
import type { MushafLine, MushafWord } from "../../types/mushaf.ts";

export interface SourceWord {
  surah: number;
  ayah: number;
  position: number;
  isAyahEnd: boolean;
  line: number;
  glyph: string;
}

/** Al-Fatihah's basmalah is its first ayah, and At-Tawbah has none. */
export function headerLinesFor(surah: number): ("surah-name" | "basmalah")[] {
  return surah === 1 || surah === 9 ? ["surah-name"] : ["surah-name", "basmalah"];
}

const toTuple = (word: SourceWord): MushafWord => [word.surah, word.ayah, word.position, word.isAyahEnd ? 1 : 0, word.glyph];

function headerLine(kind: "surah-name" | "basmalah", line: number, surah: number): MushafLine {
  return kind === "surah-name" ? { line, type: "surah-name", surah } : { line, type: "basmalah" };
}

/**
 * The opening pages (Al-Fatihah, the start of Al-Baqarah) are a small
 * decorated block in both prints. Their lines are numbered from 1 in order:
 * header first, then the text, and the page centres the block.
 */
function openingPageLines(words: SourceWord[]): MushafLine[] {
  const byLine = groupByLine(words);
  const surah = words[0]?.surah ?? 1;
  const lines: MushafLine[] = headerLinesFor(surah).map((kind, index) => headerLine(kind, index + 1, surah));

  for (const [, lineWords] of [...byLine].sort(([a], [b]) => a - b)) {
    lines.push({ line: lines.length + 1, type: "text", words: lineWords.map(toTuple) });
  }
  return lines;
}

function groupByLine(words: SourceWord[]) {
  const byLine = new Map<number, SourceWord[]>();
  for (const word of words) {
    const list = byLine.get(word.line) ?? [];
    list.push(word);
    byLine.set(word.line, list);
  }
  for (const list of byLine.values()) {
    list.sort((a, b) => a.surah - b.surah || a.ayah - b.ayah || a.position - b.position);
  }
  return byLine;
}

/**
 * Lines of one page. `nextPageFirst` is the first word of the following page:
 * when a surah starts at the top of the next page, its name (and basmalah)
 * sit in the empty lines at the bottom of this one, as in print.
 */
export function buildPageLines(
  page: number,
  words: SourceWord[],
  linesPerPage: number,
  nextPageFirst: SourceWord | null,
): MushafLine[] {
  if (page <= 2) return openingPageLines(words);

  const byLine = groupByLine(words);
  const lines = new Map<number, MushafLine>();
  for (const [line, lineWords] of byLine) lines.set(line, { line, type: "text", words: lineWords.map(toTuple) });

  const isFree = (line: number) => line >= 1 && line <= linesPerPage && !lines.has(line);

  // Each surah that starts on this page gets its header in the empty lines above it.
  const starts = words.filter((word) => word.ayah === 1 && word.position === 1 && !word.isAyahEnd);
  for (const start of starts) {
    const kinds = headerLinesFor(start.surah);
    kinds.forEach((kind, index) => {
      const line = start.line - kinds.length + index;
      if (isFree(line)) lines.set(line, headerLine(kind, line, start.surah));
    });
  }

  // A surah starting at the top of the next page: its header ends this page.
  if (nextPageFirst && nextPageFirst.ayah === 1 && nextPageFirst.position === 1) {
    const kinds = headerLinesFor(nextPageFirst.surah);
    const needed = kinds.length - (nextPageFirst.line - 1);
    const onThisPage = kinds.slice(0, Math.max(0, needed));
    onThisPage.forEach((kind, index) => {
      const line = linesPerPage - onThisPage.length + 1 + index;
      if (isFree(line)) lines.set(line, headerLine(kind, line, nextPageFirst.surah));
    });
  }

  return [...lines.values()].sort((a, b) => a.line - b.line);
}

/** Problems that must stop the data build: a page that would print wrong. */
export function pageProblems(page: number, lines: MushafLine[], linesPerPage: number): string[] {
  const problems: string[] = [];
  const numbers = lines.map((line) => line.line);
  if (new Set(numbers).size !== numbers.length) problems.push(`page ${page}: two items on one line`);
  if (numbers.some((line) => line < 1 || line > linesPerPage)) problems.push(`page ${page}: line out of 1..${linesPerPage}`);
  if (!lines.some((line) => line.type === "text")) problems.push(`page ${page}: no text`);
  return problems;
}
