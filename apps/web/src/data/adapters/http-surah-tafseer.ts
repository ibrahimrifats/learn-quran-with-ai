import type { SurahTafseerSource } from "@/data/ports/offline-ports";
import { tafseerSurahUrl } from "@/lib/offline/pack-urls";
import type { TafseerRange } from "@/lib/quran-data/tafseer-compact";

/**
 * One surah's tafseer from /api/tafseer/{lang}/{slug}. The service worker
 * answers from the device when the reader downloaded tafseer; otherwise the
 * CDN does. Kept in memory per page, so reopening the sheet is instant.
 * A failure is not remembered, so the next open tries again.
 */
export class HttpSurahTafseerSource implements SurahTafseerSource {
  private readonly loaded = new Map<string, Promise<TafseerRange[]>>();

  load(locale: string, slug: string): Promise<TafseerRange[]> {
    const url = tafseerSurahUrl(locale, slug);
    const cached = this.loaded.get(url);
    if (cached) return cached;

    const request = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(`Tafseer: HTTP ${response.status}`);
      return (await response.json()) as TafseerRange[];
    });

    this.loaded.set(url, request);
    request.catch(() => this.loaded.delete(url));
    return request;
  }
}
