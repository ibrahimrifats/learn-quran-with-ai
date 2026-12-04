/** [startMs, endMs] of one word, counted from the start of its ayah's audio file. */
export type WordTiming = [startMs: number, endMs: number];

/**
 * public/quran/timings/{surah}.json: when each word is recited, for the
 * ayah-by-ayah audio in src/config/recitation.ts. One entry per word, in the
 * same order as the Arabic text's words. Ayat whose word count did not match
 * the text are left out (no highlight rather than a wrong one).
 */
export interface SurahTimingsFile {
  reciter: string;
  source: string;
  ayat: Record<string, WordTiming[]>;
}
