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

export function indexResultsByWord(results: WordResult[]) {
  return new Map<string, WordStatus>(
    results.map((result) => [wordKey(result.ayahIndex, result.wordIndex), result.status]),
  );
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
