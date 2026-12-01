import type { SurahCatalog } from "@/data/ports/quran-ports";
import type { SurahNamesFile } from "@/types/translation";
import type { SurahSummary } from "@/types/quran";

/** What the catalog needs to load; injected so it can be tested with fakes. */
export interface SurahCatalogSources {
  /** The 114 surahs with English meanings. */
  loadIndex(): Promise<SurahSummary[]>;
  /** Translated meanings, or null when the language has none. */
  loadNames(languageCode: string): Promise<SurahNamesFile | null>;
}

/** Surah list with each meaning in the visitor's language (English fallback). */
export class QuranSurahCatalog implements SurahCatalog {
  constructor(private readonly sources: SurahCatalogSources) {}

  async list(languageCode: string): Promise<SurahSummary[]> {
    const [surahs, names] = await Promise.all([
      this.sources.loadIndex(),
      this.sources.loadNames(languageCode),
    ]);
    if (!names) return surahs;

    return surahs.map((surah) => ({ ...surah, nameTranslated: names[surah.number] ?? surah.nameTranslated }));
  }

  async findBySlug(slug: string, languageCode: string): Promise<SurahSummary | null> {
    return (await this.list(languageCode)).find((surah) => surah.slug === slug) ?? null;
  }
}
