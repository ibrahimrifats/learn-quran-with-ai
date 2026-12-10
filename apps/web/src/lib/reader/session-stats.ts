import type { Ayah } from "@/types/quran";
import type { WordResult, WordStatus } from "@/types/pronunciation";

export interface AyahProgress {
  recordedWords: number;
  totalWords: number;
  durationSeconds: number;
  correct: number;
  wrong: number;
  skipped: number;
}

type StatusCounts = Record<WordStatus, number>;

export interface SessionStats {
  totalWords: number;
  processedWords: number;
  correct: number;
  wrong: number;
  skipped: number;
  elapsedSeconds: number;
  accuracyPercent: number;
  pronunciationPercent: number | null;
  wordsPerMinute: number;
  progressPercent: number;
  isFinished: boolean;
  perAyah: AyahProgress[];
}

export function splitAyahWords(ayat: Ayah[]) {
  return ayat.map((ayah) => ayah.textArabic.split(/\s+/).filter(Boolean));
}

export function wordKey(ayahIndex: number, wordIndex: number) {
  return `${ayahIndex}:${wordIndex}`;
}

const STATUS_CODES: Record<WordStatus, string> = { correct: "c", wrong: "w", skipped: "s" };
const NOT_HEARD = "-";

/**
 * Each ayah's word statuses as one short string, one character per word
 * ("cws-": correct, wrong, skipped, not heard yet). A string compares by
 * value, so a memoised ayah whose words did not change gets an equal prop
 * and skips rendering: while the reader recites, only the ayah being
 * recited updates. O(results).
 */
export function statusLinesByAyah(results: WordResult[]): Map<number, string> {
  const codes = new Map<number, string[]>();

  for (const result of results) {
    let line = codes.get(result.ayahIndex);
    if (!line) codes.set(result.ayahIndex, (line = []));
    line[result.wordIndex] = STATUS_CODES[result.status];
  }

  return new Map([...codes].map(([ayahIndex, line]) => [ayahIndex, Array.from(line, (code) => code ?? NOT_HEARD).join("")]));
}

const STATUS_BY_CODE: Record<string, WordStatus | undefined> = { c: "correct", w: "wrong", s: "skipped" };

/** The status of one word from its ayah's status line; undefined when not heard yet. */
export function statusAt(line: string | undefined, wordIndex: number): WordStatus | undefined {
  return line ? STATUS_BY_CODE[line[wordIndex]] : undefined;
}

/**
 * `skippedLeadingWords` is how many words come before where the take began
 * (starting at ayah 70 skips the words of ayat 1 to 69). They are not
 * counted as missed: progress and "finished" measure only what the reader
 * set out to recite.
 */
export function computeSessionStats(
  ayatWords: string[][],
  results: WordResult[],
  skippedLeadingWords = 0,
): SessionStats {
  const perAyah: AyahProgress[] = ayatWords.map((words) => ({
    recordedWords: 0,
    totalWords: words.length,
    durationSeconds: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
  }));

  const totals: StatusCounts & { elapsedSeconds: number } = {
    correct: 0,
    wrong: 0,
    skipped: 0,
    elapsedSeconds: 0,
  };

  for (const result of results) {
    const ayah = perAyah[result.ayahIndex];
    if (!ayah) continue;

    const field = result.status;

    ayah.recordedWords += 1;
    ayah.durationSeconds += result.durationSeconds;
    ayah[field] += 1;

    totals[field] += 1;
    totals.elapsedSeconds += result.durationSeconds;
  }

  const totalWords = Math.max(0, perAyah.reduce((sum, ayah) => sum + ayah.totalWords, 0) - skippedLeadingWords);
  const processedWords = Math.min(results.length, totalWords);
  const judgedWords = totals.correct + totals.wrong;

  return {
    ...totals,
    totalWords,
    processedWords,
    perAyah,
    accuracyPercent: processedWords ? Math.round((totals.correct / processedWords) * 100) : 100,
    pronunciationPercent: judgedWords ? Math.round((totals.correct / judgedWords) * 100) : null,
    wordsPerMinute:
      totals.elapsedSeconds > 0 ? Math.round(processedWords / (totals.elapsedSeconds / 60)) : 0,
    progressPercent: totalWords ? Math.round((processedWords / totalWords) * 100) : 0,
    isFinished: totalWords > 0 && processedWords >= totalWords,
  };
}

/** How many words come before ayah `ayahIndex` (its global word position). */
export function wordsBeforeAyah(ayatWords: string[][], ayahIndex: number) {
  let total = 0;
  for (let index = 0; index < ayahIndex && index < ayatWords.length; index += 1) total += ayatWords[index].length;
  return total;
}

export function globalWordIndex(ayatWords: string[][], position: number) {
  let remaining = position;

  for (let ayahIndex = 0; ayahIndex < ayatWords.length; ayahIndex += 1) {
    const length = ayatWords[ayahIndex].length;
    if (remaining < length) return { ayahIndex, wordIndex: remaining };
    remaining -= length;
  }

  return null;
}

/**
 * Rewinds a take to the first word of `ayahIndex`, so the reader can recite
 * that ayah again. Results map one to one onto word positions from
 * `startOffset`, so a rewind keeps the first `keep` results and drops the
 * rest. Rewinding to before where the take began moves the start there.
 * O(ayahIndex) time, O(1) space.
 */
export function rewindToAyah(ayatWords: string[][], startOffset: number, resultCount: number, ayahIndex: number) {
  const position = wordsBeforeAyah(ayatWords, ayahIndex);
  if (position <= startOffset) return { startOffset: position, keep: 0 };
  return { startOffset, keep: Math.min(resultCount, position - startOffset) };
}

/**
 * Where to resume Read with AI on another day (0-based ayah index): the ayah
 * the take stopped in, which is the next ayah when it stopped at an ayah's
 * end, or the last ayah once the surah is done. Null when nothing was read.
 */
export function nextAyahIndexAfter(ayatWords: string[][], startOffset: number, resultCount: number): number | null {
  const position = startOffset + resultCount;
  const next = globalWordIndex(ayatWords, position);
  // Past the last word: the whole surah was read.
  if (next === null) return position > 0 ? ayatWords.length - 1 : null;
  // Mid-ayah: the ayah in progress is the one to read again.
  return position > startOffset ? next.ayahIndex : null;
}
