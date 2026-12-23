import type { SurahTafseerSource } from "@/data/ports/offline-ports";
import type { TafseerSourceInfo } from "@/data/ports/quran-ports";
import { TAFSEER_SOURCES_URL, tafseerSourceSurahUrl, tafseerSurahUrl } from "@/lib/offline/pack-urls";
import type { TafseerRange } from "@/lib/quran-data/tafseer-compact";

/**
 * Tafseer from /api/tafseer. For the language's own tafseer the service
 * worker answers from the device when the reader downloaded it; otherwise the
 * CDN does. Kept in memory per page, so reopening the sheet is instant.
 * A failure is not remembered, so the next open tries again.
 */
export class HttpSurahTafseerSource implements SurahTafseerSource {
  private readonly loaded = new Map<string, Promise<unknown>>();

  load(locale: string, slug: string, sourceId: string | null): Promise<TafseerRange[]> {
    return this.getJson(sourceId ? tafseerSourceSurahUrl(sourceId, slug) : tafseerSurahUrl(locale, slug));
  }

  sources(): Promise<TafseerSourceInfo[]> {
    return this.getJson(TAFSEER_SOURCES_URL);
  }

  private getJson<T>(url: string): Promise<T> {
    const cached = this.loaded.get(url);
    if (cached) return cached as Promise<T>;

    const request = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`Tafseer: HTTP ${response.status}`);
      return (await response.json()) as T;
    });

    this.loaded.set(url, request);
    request.catch(() => this.loaded.delete(url));
    return request;
  }
}
