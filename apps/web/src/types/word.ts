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

/**
 * words/transliteration/{surah}.json and words/gloss/{lang}/{surah}.json
 * (scripts/build-words.ts): one value per word, at the same index as the
 * words of our Uthmani text. Null for a hizb or sajdah sign, or the second
 * token of a word the source keeps as one.
 */
export interface WordValuesFile {
  surah: number;
  ayat: { ayah: number; words: (string | null)[] }[];
}

/** One word-by-word gloss set, as credited in words/manifest.json. */
export interface WordGlossInfo {
  /** ISO code, e.g. "bn"; also the folder name under words/gloss/. */
  languageCode: string;
  /** English name of the language, e.g. "bengali". */
  languageName: string;
  /** The source's own name for the set, e.g. "Bengali wbw translation". */
  name: string;
  author: string | null;
}

/** words/manifest.json: what word data exists and where it came from. */
export interface WordDataManifest {
  source: { name: string; url: string; api: string; retrievedAt: string };
  transliteration: { languageCode: string; scheme: string } | null;
  glosses: WordGlossInfo[];
}

/** One word's morphology from QUL (scripts/build-grammar.ts). A field is absent when the source has none; nothing is guessed. */
export interface WordMorphology {
  /** Root letters, e.g. "ر ح م". */
  root?: string;
  lemma?: string;
  stem?: string;
}

/**
 * words/grammar/{surah}.json: per ayah, per word of our Uthmani text, the
 * morphology of the source word(s) it holds (two when quran.com splits what
 * our text writes as one word). Null for a hizb or sajdah sign.
 */
export interface WordGrammarFile {
  surah: number;
  ayat: { ayah: number; words: (WordMorphology[] | null)[] }[];
}

export interface WordGrammarManifest {
  source: { name: string; url: string; licence: string; approvedBy: string; files: { name: string; sha256: string }[]; builtAt: string };
}
