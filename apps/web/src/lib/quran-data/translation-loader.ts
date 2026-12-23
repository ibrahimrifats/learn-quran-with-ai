import "server-only";

import * as Sentry from "@sentry/nextjs";
import { cacheLife } from "next/cache";

import type { IndopakSurahFile } from "@/lib/reader/arabic-script";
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
  if (!manifest) throw new Error("Quran data missing: run `pnpm data:translations`");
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
 * The surah's words in IndoPak script (scripts/build-indopak.ts), one list per
 * ayah, at the same indexes as the Uthmani words. Null when the file is missing:
 * the reader then shows the Uthmani text.
 */
export async function getIndopakWords(surah: number): Promise<string[][] | null> {
  "use cache";
  cacheLife("max");

  assertSurahNumber(surah);
  const file = await quranDataSource.readJson<IndopakSurahFile>(`arabic-indopak/${surah}.json`);
  return file ? file.ayat.map((ayah) => ayah.words) : null;
}

/**
 * `unknown`: the manifest does not list this id. The id is checked against
 * the manifest (an allowlist) before it touches a file path, so a URL value
 * like "../../secrets" can never escape the data folder (path traversal).
 * `missing`: listed, but its file is not on this server (a deploy without
 * the translation files): the caller falls back and reports it.
 *
 * A result, not a thrown error: a cached function that throws while a page
 * is prerendered fails the whole build ("unexpected cache miss").
 */
export type TranslationLookup =
  | { status: "found"; file: TranslationSurahFile }
  | { status: "unknown" }
  | { status: "missing" };

export async function getTranslationSurah(translationId: string, surah: number): Promise<TranslationLookup> {
  "use cache";
  cacheLife("max");

  assertSurahNumber(surah);
  const { translations } = await getTranslationManifest();
  if (!translations.some((translation) => translation.id === translationId)) return { status: "unknown" };

  const file = await quranDataSource.readJson<TranslationSurahFile>(`translations/${translationId}/${surah}.json`);
  return file ? { status: "found", file } : { status: "missing" };
}

/** Translations already reported missing in this process: one warning each, not one per surah and language. */
const reportedMissing = new Set<string>();

/** The requested translation, or null (and a warning) when it can't be read. */
async function readTranslationOrReport(translationId: string, surah: number) {
  const lookup = await getTranslationSurah(translationId, surah);
  if (lookup.status === "found") return lookup.file;

  if (lookup.status === "missing" && !reportedMissing.has(translationId)) {
    reportedMissing.add(translationId);
    // Readers still get English, but the gap must not stay silent: this is
    // how /bn showed English without anyone knowing.
    const message = `Translation files missing on this server: ${translationId} (first seen at surah ${surah})`;
    console.warn(message);
    Sentry.captureMessage(message, { level: "warning", tags: { translationId } });
  }
  return null;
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

import { translationCredit } from "./translation-format";

export { formatTranslationName } from "./translation-format";


export interface SurahAyatResult {
  ayat: Ayah[];
  /** The translation actually used: the requested one, or the fallback. */
  translationId: string;
  /** Names that translation, its publisher and its version. */
  credit: string;
}

/**
 * Arabic + translation merged into the `Ayah[]` shape the reader UI already
 * uses. A missing translation (unknown id, or a server without the
 * generated files) falls back to English instead of failing.
 */
export async function getSurahAyat(surah: number, translationId: string): Promise<SurahAyatResult> {
  const [arabic, requested] = await Promise.all([
    getArabicSurah(surah),
    readTranslationOrReport(translationId, surah),
  ]);

  const translation = requested ?? (await readTranslationOrReport(FALLBACK_TRANSLATION_ID, surah));

  // Map lookup keeps the merge O(n) instead of O(n²) for long surahs (286 ayat).
  const translationByAyah = new Map(translation?.ayat.map((ayah) => [ayah.ayah, ayah]));

  return {
    translationId: translation?.translationId ?? FALLBACK_TRANSLATION_ID,
    credit: translationCredit(translation ?? { translationId: FALLBACK_TRANSLATION_ID }),
    ayat: arabic.ayat.map((ayah) => {
      const translated = translationByAyah.get(ayah.ayah);
      return {
        number: ayah.ayah,
        textArabic: ayah.text,
        translation: translated?.text ?? "",
        ...(translated?.footnotes ? { footnotes: translated.footnotes } : {}),
      };
    }),
  };
}
