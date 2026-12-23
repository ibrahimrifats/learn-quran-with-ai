import type { SurahCatalog, TafseerCoverage, TafseerReader } from "@/data/ports/quran-ports";
import type { Tafseer } from "@/types/quran";

/** Raw entries for one surah and language; each may cover several ayat. */
export interface TafseerEntry {
  sourceName: string;
  sourceDescription: string | null;
  languageCode: string;
  ayahFrom: number;
  ayahTo: number;
  paragraphs: string[];
}

export type LoadSurahTafseer = (surahNumber: number, languageCode: string) => Promise<TafseerEntry[]>;
export type LoadTafseerLanguages = () => Promise<string[]>;
export type LoadTafseerCoverage = (languageCode: string) => Promise<TafseerCoverage>;

const FALLBACK_LANGUAGE = "en";

/**
 * Tafseer from a data source (the database today). The source is injected,
 * so this class is tested with fakes and works unchanged with any backend.
 *
 * The visitor's language first, English as a fallback. An entry that covers
 * ayat 6–7 is returned for both 6 and 7.
 */
export class SourcedTafseerReader implements TafseerReader {
  constructor(
    private readonly surahs: SurahCatalog,
    private readonly load: LoadSurahTafseer,
    private readonly loadLanguages: LoadTafseerLanguages,
    private readonly loadCoverage: LoadTafseerCoverage,
  ) {}

  availableLanguages(): Promise<string[]> {
    return this.loadLanguages();
  }

  coverage(languageCode: string): Promise<TafseerCoverage> {
    return this.loadCoverage(languageCode);
  }

  private async entriesFor(slug: string, languageCode: string): Promise<TafseerEntry[]> {
    const surah = await this.surahs.findBySlug(slug, languageCode);
    if (!surah) return [];

    const entries = await this.load(surah.number, languageCode);
    if (entries.length > 0 || languageCode === FALLBACK_LANGUAGE) return entries;
    return this.load(surah.number, FALLBACK_LANGUAGE);
  }

  async forSurah(slug: string, languageCode: string): Promise<Tafseer[]> {
    const entries = await this.entriesFor(slug, languageCode);

    // One Tafseer per ayah, as the reader looks tafseer up by ayah number.
    return entries.flatMap((entry) =>
      Array.from({ length: entry.ayahTo - entry.ayahFrom + 1 }, (_, offset) => ({
        ayahNumber: entry.ayahFrom + offset,
        languageCode: entry.languageCode,
        sourceName: entry.sourceName,
        sourceDescription: entry.sourceDescription,
        paragraphs: entry.paragraphs,
      })),
    );
  }

  async forAyah(slug: string, ayahNumber: number, languageCode: string): Promise<Tafseer | null> {
    return (await this.forSurah(slug, languageCode)).find((entry) => entry.ayahNumber === ayahNumber) ?? null;
  }
}

/**
 * Null Object: used when no tafseer source is configured. Always empty, so
 * every ayah shows "Tafseer coming soon" and no caller needs an if-check.
 */
export class NoTafseerReader implements TafseerReader {
  async forSurah(): Promise<Tafseer[]> {
    return [];
  }

  async forAyah(): Promise<Tafseer | null> {
    return null;
  }

  async availableLanguages(): Promise<string[]> {
    return [];
  }
  async coverage(languageCode: string): Promise<TafseerCoverage> {
    return { languageCode, surahs: {}, bytes: {} };
  }
}
