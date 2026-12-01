/**
 * Shapes of the static files written by `scripts/build-translations.ts`
 * and read by `src/lib/quran-data`. Both sides import this file so the
 * writer and reader can never disagree.
 */

export interface TranslationInfo {
  /** QuranEnc key, e.g. "bengali_rwwad". Also the folder name. */
  id: string;
  /** Site locale code from `src/config/languages.ts`, e.g. "bn". */
  languageCode: string;
  sourceUrl: string;
  ayahCount: number;
}

export interface TranslationManifest {
  surahCount: number;
  translations: TranslationInfo[];
}

export interface ArabicAyah {
  ayah: number;
  text: string;
}

export interface ArabicSurahFile {
  surah: number;
  ayat: ArabicAyah[];
}

export interface TranslatedAyah {
  ayah: number;
  text: string;
  /** Omitted when the ayah has no footnotes, to keep files small. */
  footnotes?: string;
}

/** Surah number → translated name, e.g. { "1": "সূচনা" }. May be partial. */
export type SurahNamesFile = Record<number, string>;

export interface TranslationSurahFile {
  translationId: string;
  surah: number;
  ayat: TranslatedAyah[];
}
