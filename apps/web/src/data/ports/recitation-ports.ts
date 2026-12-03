import type { WordTiming } from "@/types/recitation-timing";

/** Word timings for one surah, by ayah number. */
export type SurahTimings = ReadonlyMap<number, WordTiming[]>;

/**
 * When each word is recited in the reference audio, so the reader can
 * highlight it. Used in the browser, and only after a reader presses play.
 */
export interface RecitationTimingReader {
  /** Null when the surah has no timings or they could not be loaded. Never throws. */
  getSurahTimings(surahNumber: number): Promise<SurahTimings | null>;
}
