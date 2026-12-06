import type { ScriptureReader, SurahCatalog, TranslationSource } from "@/data/ports/quran-ports";
import type { SurahDetail } from "@/types/quran";

/**
 * Builds a full surah (Arabic + translation) from two ports. It knows
 * nothing about files, CDNs or databases: those arrive through the
 * constructor (dependency injection), which is why it can be unit-tested
 * with fakes and reused unchanged when the data moves to another backend.
 */
export class QuranScriptureReader implements ScriptureReader {
  constructor(
    private readonly surahs: SurahCatalog,
    private readonly translations: TranslationSource,
    private readonly indopakWords: (surahNumber: number) => Promise<string[][] | null> = async () => null,
  ) {}

  getIndopakWords(surahNumber: number) {
    return this.indopakWords(surahNumber);
  }

  async getSurah(slug: string, languageCode: string, preferredTranslationId?: string | null): Promise<SurahDetail | null> {
    const summary = await this.surahs.findBySlug(slug, languageCode);
    if (!summary) return null;

    // An unknown preferred id (e.g. a removed translation in an old cookie)
    // quietly falls back to the language default instead of failing.
    const isPreferredAvailable =
      preferredTranslationId != null &&
      (await this.translations.list()).some((translation) => translation.id === preferredTranslationId);

    const requestedId = isPreferredAvailable
      ? (preferredTranslationId as string)
      : await this.translations.defaultTranslationId(languageCode);
    const { ayat, translationId } = await this.translations.loadAyat(summary.number, requestedId);

    return {
      ...summary,
      titleArabic: `سورة ${summary.nameArabic}`,
      translationId,
      translationSource: this.translations.credit(translationId),
      ayat,
    };
  }
}
