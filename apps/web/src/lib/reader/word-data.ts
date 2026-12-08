import type { WordDataManifest, WordValuesFile } from "@/types/word";

/**
 * Word-by-word data (scripts/build-words.ts): which gloss language to show,
 * and turning a per-surah file into one value list per ayah.
 *
 * Pure module, shared by the reader hook and tests.
 */

export const WORD_GLOSS_FALLBACK = "en";

/**
 * The reader's choice if it exists, else the app's language, else English.
 * Never a language without data: a gloss is never machine-translated.
 */
export function resolveGlossLanguage(chosen: string | null, locale: string, manifest: WordDataManifest | null): string {
  const available = new Set(manifest?.glosses.map((gloss) => gloss.languageCode));
  if (chosen && available.has(chosen)) return chosen;
  if (available.has(locale)) return locale;
  return WORD_GLOSS_FALLBACK;
}

/**
 * One list per ayah, in the surah's ayah order (`ayahNumbers`). An ayah
 * missing from the file gets an empty list, so the reader shows nothing
 * for it instead of shifting the next ayah's words up.
 */
export function wordsByAyah(file: WordValuesFile, ayahNumbers: readonly number[]): (string | null)[][] {
  const byAyah = new Map(file.ayat.map((ayah) => [ayah.ayah, ayah.words]));
  return ayahNumbers.map((number) => byAyah.get(number) ?? []);
}

/** The ayah's transliteration as one line: the words' values with gaps skipped. */
export const joinTransliteration = (words: readonly (string | null)[]) => words.filter(Boolean).join(" ");
