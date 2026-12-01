import "server-only";

import { cacheLife } from "next/cache";

import type { Ayah } from "@/types/quran";
import type {
  ArabicSurahFile,
  SurahNamesFile,
  TranslationInfo,
  TranslationManifest,
  TranslationSurahFile,
} from "@/types/translation";

import { quranDataSource } from "./data-source";

/**
 * Server-only access to the per-surah files from
 * `scripts/build-translations.ts`. Each request reads only the one surah
 * and one translation it renders, never the whole data set.
 *
 * Every read uses `"use cache"` + `cacheLife("max")`: Quran text never
 * changes, so after the first read it is served from Next's cache, and
 * pages that use it can be prerendered into the static shell.
 */

const SURAH_COUNT = 114;
export const FALLBACK_TRANSLATION_ID = "english_saheeh";

function assertSurahNumber(surah: number) {
  if (!Number.isInteger(surah) || surah < 1 || surah > SURAH_COUNT) {
    throw new RangeError(`Surah must be an integer from 1 to ${SURAH_COUNT}, got ${surah}`);
  }
}

export async function getTranslationManifest(): Promise<TranslationManifest> {
  "use cache";
  cacheLife("max");

  const manifest = await quranDataSource.readJson<TranslationManifest>("manifest.json");
  if (!manifest) throw new Error("Quran data missing: run `pnpm data:translations <csv-folder>`");
  return manifest;
}

/** All translations for one locale, e.g. "en" → english_saheeh, english_rwwad, … */
export async function getTranslationsForLanguage(languageCode: string): Promise<TranslationInfo[]> {
  const { translations } = await getTranslationManifest();
  return translations.filter((translation) => translation.languageCode === languageCode);
}

/**
 * The translation a locale shows by default: its first in the manifest, or
 * English for locales without one (e.g. "ar", where the text is the original).
 */
export async function getDefaultTranslationId(languageCode: string): Promise<string> {
  const [first] = await getTranslationsForLanguage(languageCode);
  return first?.id ?? FALLBACK_TRANSLATION_ID;
}

export async function getArabicSurah(surah: number): Promise<ArabicSurahFile> {
  "use cache";
  cacheLife("max");

  assertSurahNumber(surah);
  const file = await quranDataSource.readJson<ArabicSurahFile>(`arabic/${surah}.json`);
  if (!file) throw new Error(`Arabic text missing for surah ${surah}`);
  return file;
}

/**
 * Returns null for an unknown translation id. The id is checked against the
 * manifest (an allowlist) before it touches a file path, so a URL value
 * like "../../secrets" can never escape the data folder (path traversal).
 */
export async function getTranslationSurah(translationId: string, surah: number): Promise<TranslationSurahFile | null> {
  "use cache";
  cacheLife("max");

  assertSurahNumber(surah);
  const { translations } = await getTranslationManifest();
  if (!translations.some((translation) => translation.id === translationId)) return null;

  return quranDataSource.readJson<TranslationSurahFile>(`translations/${translationId}/${surah}.json`);
}

/**
 * Surah number → name in `languageCode`, or null when that language has no
 * names file (the caller then keeps the English meaning). The code is only
 * used after matching a safe pattern, so it cannot build a path elsewhere.
 */
export async function getSurahNames(languageCode: string): Promise<SurahNamesFile | null> {
  "use cache";
  cacheLife("max");

  if (!/^[a-z]{2,3}$/.test(languageCode)) return null;
  return quranDataSource.readJson<SurahNamesFile>(`surah-names/${languageCode}.json`);
}

/** "english_hilali_khan" → "Hilali Khan", for the translation credit line. */
export function formatTranslationName(translationId: string) {
  return translationId
    .split("_")
    .slice(1)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Footnote markers like "[2]" point to notes the reader does not show yet.
const FOOTNOTE_MARKER = /\s?\[\d+\]/g;

export interface SurahAyatResult {
  ayat: Ayah[];
  /** The translation actually used: the requested one, or the fallback. */
  translationId: string;
}

/**
 * Arabic + translation merged into the `Ayah[]` shape the reader UI already
 * uses. A missing translation (unknown id, or a fresh clone without the
 * generated files) falls back to English instead of failing.
 */
export async function getSurahAyat(surah: number, translationId: string): Promise<SurahAyatResult> {
  const [arabic, requested] = await Promise.all([
    getArabicSurah(surah),
    getTranslationSurah(translationId, surah),
  ]);

  const translation = requested ?? (await getTranslationSurah(FALLBACK_TRANSLATION_ID, surah));

  // Map lookup keeps the merge O(n) instead of O(n²) for long surahs (286 ayat).
  const translationByAyah = new Map(translation?.ayat.map((ayah) => [ayah.ayah, ayah.text]));

  return {
    translationId: translation?.translationId ?? FALLBACK_TRANSLATION_ID,
    ayat: arabic.ayat.map((ayah) => ({
      number: ayah.ayah,
      textArabic: ayah.text,
      translation: (translationByAyah.get(ayah.ayah) ?? "").replace(FOOTNOTE_MARKER, ""),
    })),
  };
}
