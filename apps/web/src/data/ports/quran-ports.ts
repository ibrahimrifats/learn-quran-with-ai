import type { Language } from "@/types/language";
import type { Ayah, SurahDetail, SurahSummary, Tafseer } from "@/types/quran";
import type { TranslationInfo } from "@/types/translation";

/**
 * Ports: the small contracts pages depend on. A page never imports a file
 * reader, Supabase or an HTTP client, only one of these interfaces, so any
 * implementation (files, Supabase, a FastAPI service, a test fake) can be
 * swapped in without touching the page.
 *
 * SOLID in short:
 * - Interface Segregation: one interface per job, so a page that only lists
 *   surahs does not depend on tafseer.
 * - Dependency Inversion: pages and adapters both depend on these types;
 *   neither depends on the other.
 * - Liskov Substitution: every implementation must honour the documented
 *   behaviour (e.g. "returns null when not found", never throws for that).
 */

/** The interface languages; they also define the URL routes (/bn/...). */
export interface LanguageCatalog {
  list(): Promise<Language[]>;
}

/** The 114 surahs, with `nameTranslated` in the requested language. */
export interface SurahCatalog {
  list(languageCode: string): Promise<SurahSummary[]>;
  /** Null when no surah has this slug. */
  findBySlug(slug: string, languageCode: string): Promise<SurahSummary | null>;
}

/** One surah's Arabic text with a translation. */
export interface ScriptureReader {
  /**
   * Null when no surah has this slug. Uses `preferredTranslationId` when it
   * exists (the reader's choice in settings), else the language's default,
   * else English.
   */
  getSurah(slug: string, languageCode: string, preferredTranslationId?: string | null): Promise<SurahDetail | null>;
  /** The surah's words in IndoPak script, index for index with the Uthmani words; null when not available. */
  getIndopakWords(surahNumber: number): Promise<string[][] | null>;
}

/** What one language's own tafseer covers, without its text. No English fallback here. */
export interface TafseerCoverage {
  languageCode: string;
  /** Surah number → the ayat explained, as inclusive [from, to] ranges. */
  surahs: Record<number, [number, number][]>;
  /** Surah number → size of its text, for a download estimate. */
  bytes: Record<number, number>;
}

/** One tafseer a reader can choose. */
export interface TafseerSourceInfo {
  /** e.g. "bn_abu_bakr_zakaria". */
  id: string;
  name: string;
  languageCode: string;
  description: string | null;
  sourceUrl: string | null;
}

export interface TafseerReader {
  /** Every tafseer that has text, by language, then our priority. New ones appear without a deploy. */
  sources(): Promise<TafseerSourceInfo[]>;
  /** One chosen tafseer's text for a surah. Null when there is no such source or surah. */
  forSurahFromSource(slug: string, sourceId: string): Promise<Tafseer[] | null>;
  forSurah(slug: string, languageCode: string): Promise<Tafseer[]>;
  /** Null when there is no tafseer for this ayah yet. */
  forAyah(slug: string, ayahNumber: number, languageCode: string): Promise<Tafseer | null>;
  /** Language codes that have any tafseer, e.g. ["bn"]. Empty when there is none. */
  availableLanguages(): Promise<string[]>;
  /** One cheap query for the whole Quran: use it to list or count, never `forSurah` in a loop. */
  coverage(languageCode: string): Promise<TafseerCoverage>;
}

/**
 * Where translated ayat come from. ScriptureReader depends on this port, not
 * on the file/CDN loader directly, so it can be tested with a fake.
 */
export interface TranslationSource {
  /** The translation a language shows by default (its first, or English). */
  defaultTranslationId(languageCode: string): Promise<string>;
  /** Arabic + translation, which translation was actually used, and its credit line. */
  loadAyat(surahNumber: number, translationId: string): Promise<{ ayat: Ayah[]; translationId: string; credit: string }>;
  /** Every available translation (77 today), for the settings picker. */
  list(): Promise<TranslationInfo[]>;
}
