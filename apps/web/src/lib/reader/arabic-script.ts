/**
 * The script the reader shows the Quran in. Pure module: the server, the
 * browser and tests share it.
 *
 * - uthmani: our Arabic text (arabic/{surah}.json), in the Amiri fonts.
 * - indopak: the same words in the IndoPak (South Asian) script and its
 *   Nastaleeq font (arabic-indopak/{surah}.json, built by scripts/build-indopak.ts).
 *
 * Only what is drawn changes. Recitation, search and sharing keep using the
 * Uthmani text, and every IndoPak word sits at the same index as its Uthmani
 * word, so marking words while reciting works in both scripts.
 */

export const ARABIC_SCRIPTS = ["uthmani", "indopak"] as const;
export type ArabicScript = (typeof ARABIC_SCRIPTS)[number];

/** Where readers learn the Quran in the IndoPak script. */
const INDOPAK_LOCALES = new Set(["bn", "ur", "hi", "as", "pa"]);

export const isArabicScript = (value: unknown): value is ArabicScript =>
  typeof value === "string" && (ARABIC_SCRIPTS as readonly string[]).includes(value);

export const defaultScriptFor = (locale: string): ArabicScript => (INDOPAK_LOCALES.has(locale) ? "indopak" : "uthmani");

/** The reader's choice, or their language's default when they haven't chosen. */
export const resolveScript = (chosen: ArabicScript | null, locale: string): ArabicScript => chosen ?? defaultScriptFor(locale);

/** arabic-indopak/{surah}.json: per ayah, the words in IndoPak script. */
export interface IndopakSurahFile {
  surah: number;
  ayat: { ayah: number; words: string[] }[];
}

/** The IndoPak font, served by this site (84 KB, cached for a year). */
export const INDOPAK_FONT_URL = "/fonts/indopak-nastaleeq.woff2";
