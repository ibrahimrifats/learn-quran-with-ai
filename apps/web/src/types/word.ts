import type { ArabicRoot, GrammaticalRole, PartOfSpeech } from "./dictionary";

/**
 * PLANNED (not used yet): word-by-word Quran data.
 *
 * Types only, so the future feature has a stable shape to build against.
 * Nothing renders these yet; see docs/architecture.md.
 */

/** Address of one word: surah 2, ayah 255, word 3 (1-based). */
export interface WordRef {
  surah: number;
  ayah: number;
  position: number;
}

export interface QuranWord {
  ref: WordRef;
  /** Uthmani script with full harakat, as printed in the mushaf. */
  arabic: string;
  transliteration?: string;
  /** The word's meaning in the requested language, e.g. "the Most Merciful". */
  gloss: string;
  /** Word info shown on tap: class, role in the ayah, root. */
  partOfSpeech?: PartOfSpeech;
  grammaticalRoles?: GrammaticalRole[];
  root?: ArabicRoot;
  /** Links the word to its full dictionary entry. */
  lemmaId?: string;
  audioUrl?: string;
}
