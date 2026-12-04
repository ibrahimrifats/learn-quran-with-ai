import type { RecitationTimingReader, SurahTimings } from "@/data/ports/recitation-ports";
import type { SurahTimingsFile } from "@/types/recitation-timing";

type Fetcher = (url: string) => Promise<Response>;

/**
 * Reads public/quran/timings/{surah}.json (built by `pnpm data:timings`)
 * from our own domain or the Quran data CDN. Each surah is fetched once per
 * page; a failed load is forgotten so the next play can try again.
 */
export class StaticRecitationTimingReader implements RecitationTimingReader {
  private readonly cache = new Map<number, Promise<SurahTimings | null>>();

  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: Fetcher = (url) => fetch(url),
  ) {}

  getSurahTimings(surahNumber: number): Promise<SurahTimings | null> {
    const cached = this.cache.get(surahNumber);
    if (cached) return cached;

    const loading = this.load(surahNumber).then((timings) => {
      if (!timings) this.cache.delete(surahNumber);
      return timings;
    });

    this.cache.set(surahNumber, loading);
    return loading;
  }

  private async load(surahNumber: number): Promise<SurahTimings | null> {
    try {
      const response = await this.fetcher(`${this.baseUrl}/timings/${surahNumber}.json`);
      if (!response.ok) return null;

      const file = (await response.json()) as SurahTimingsFile;
      return new Map(Object.entries(file.ayat ?? {}).map(([ayah, words]) => [Number(ayah), words]));
    } catch {
      return null;
    }
  }
}
