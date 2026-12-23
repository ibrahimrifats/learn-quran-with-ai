import type { AyahPreview, AyahPreviewReader } from "@/data/ports/search-ports";
import { stripFootnoteMarkers, translationCredit } from "@/lib/quran-data/translation-format";
import type { ArabicSurahFile, TranslationSurahFile } from "@/types/translation";

// Translation ids are folder names like "english_saheeh". Anything else (an
// edited cookie) is refused before it becomes part of a URL.
const TRANSLATION_ID = /^[a-z0-9_]+$/;

/**
 * Reads one ayah from the static per-surah files the reader already uses
 * (public/quran or the CDN). The browser and the service worker cache them,
 * so a second lookup in the same surah costs nothing. Files are kept in
 * memory per page; a failure is forgotten so the next lookup retries.
 */
export class StaticAyahPreviewReader implements AyahPreviewReader {
  private readonly files = new Map<string, Promise<unknown>>();

  constructor(private readonly baseUrl: string) {}

  async load(surah: number, ayah: number, translationId: string): Promise<AyahPreview> {
    const arabicFile = this.json<ArabicSurahFile>(`${this.baseUrl}/arabic/${surah}.json`);
    const translationFile = TRANSLATION_ID.test(translationId)
      ? this.json<TranslationSurahFile>(`${this.baseUrl}/translations/${translationId}/${surah}.json`).catch(() => null)
      : Promise.resolve(null);

    const [arabic, translation] = await Promise.all([arabicFile, translationFile]);
    const arabicText = arabic.ayat.find((item) => item.ayah === ayah)?.text;
    if (!arabicText) throw new Error(`Ayah ${surah}:${ayah} not found`);

    const translated = translation?.ayat.find((item) => item.ayah === ayah)?.text;
    if (!translation || !translated) return { arabic: arabicText, translation: null, credit: null };
    return { arabic: arabicText, translation: stripFootnoteMarkers(translated), credit: translationCredit(translation) };
  }

  private json<T>(url: string): Promise<T> {
    const cached = this.files.get(url);
    if (cached) return cached as Promise<T>;

    const request = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return response.json() as Promise<T>;
    });
    this.files.set(url, request);
    request.catch(() => this.files.delete(url));
    return request;
  }
}
