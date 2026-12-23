import type { SurahCatalog, TafseerCoverage, TafseerReader, TafseerSourceInfo } from "@/data/ports/quran-ports";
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

export interface TafseerSourceLoaders {
  list: () => Promise<TafseerSourceInfo[]>;
  surah: (surahNumber: number, sourceId: string) => Promise<TafseerEntry[]>;
}

const FALLBACK_LANGUAGE = "en";

/** One Tafseer per ayah, as the reader looks tafseer up by ayah number. */
const perAyah = (entries: TafseerEntry[]): Tafseer[] =>
  entries.flatMap(({ ayahFrom, ayahTo, languageCode, sourceName, sourceDescription, paragraphs }) =>
    Array.from({ length: ayahTo - ayahFrom + 1 }, (_, offset) => ({
      ayahNumber: ayahFrom + offset,
      languageCode,
      sourceName,
      sourceDescription,
      paragraphs,
    })),
  );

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
    private readonly bySource: TafseerSourceLoaders,
  ) {}

  sources(): Promise<TafseerSourceInfo[]> {
    return this.bySource.list();
  }

  async forSurahFromSource(slug: string, sourceId: string): Promise<Tafseer[] | null> {
    // Listed ids only: a made-up id never reaches the text query or its cache.
    const [surah, sources] = await Promise.all([this.surahs.findBySlug(slug, FALLBACK_LANGUAGE), this.bySource.list()]);
    if (!surah || !sources.some((source) => source.id === sourceId)) return null;
    return perAyah(await this.bySource.surah(surah.number, sourceId));
  }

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
    return perAyah(await this.entriesFor(slug, languageCode));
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
  async sources(): Promise<TafseerSourceInfo[]> {
    return [];
  }

  async forSurahFromSource(): Promise<Tafseer[] | null> {
    return null;
  }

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
