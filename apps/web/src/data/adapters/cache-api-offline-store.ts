import type {
  DownloadOptions,
  OfflineIndex,
  OfflineStatus,
  OfflineStore,
  OfflineSurah,
} from "@/data/ports/offline-ports";
import { DATA_CACHE, pageCacheName } from "@/lib/offline/cache-names";
import { audioUrls, quranPageUrls, surahPageUrls, tafseerUrls, translationUrls } from "@/lib/offline/pack-urls";
import { runPack } from "@/lib/offline/run-pack";

const AUDIO_FILE = /\/(\d{3})(\d{3})\.mp3$/;
const TAFSEER_SURAH = /^\/api\/tafseer\/[^/]+\/[^/]+$/;
const DELETE_BATCH = 200;

/** Many small deletes at once would stall the page; a few hundred at a time do not. */
async function deleteKeys(cache: Cache, keys: readonly Request[]) {
  for (let start = 0; start < keys.length; start += DELETE_BATCH) {
    await Promise.all(keys.slice(start, start + DELETE_BATCH).map((key) => cache.delete(key)));
  }
}

const pathOf = (key: Request) => new URL(key.url).pathname;

/**
 * Downloads stored with the Cache API, where the service worker (public/sw.js)
 * reads them when the network is slow or gone. The page writes and the
 * worker reads, so a download keeps working across reloads and updates.
 */
export class CacheApiOfflineStore implements OfflineStore {
  constructor(
    private readonly appVersion: string,
    private readonly dataBaseUrl: string,
  ) {}

  isSupported() {
    return typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;
  }

  async index(locale: string): Promise<OfflineIndex> {
    const response = await fetch(`/api/offline/${encodeURIComponent(locale)}`);
    if (!response.ok) throw new Error(`Offline index: HTTP ${response.status}`);
    return (await response.json()) as OfflineIndex;
  }

  async audioSizes(): Promise<number[]> {
    const response = await fetch(`${this.dataBaseUrl}/audio-sizes.json`);
    if (!response.ok) throw new Error(`Audio sizes: HTTP ${response.status}`);
    return ((await response.json()) as { bytes: number[] }).bytes;
  }

  async status(locale: string, index: OfflineIndex): Promise<OfflineStatus> {
    const [pages, data] = await Promise.all([
      caches.open(pageCacheName(this.appVersion)),
      caches.open(DATA_CACHE),
    ]);
    const [pageKeys, dataKeys] = await Promise.all([pages.keys(), data.keys()]);

    const wantedPages = new Set(surahPageUrls(locale, index.surahs));
    const pagesDone = pageKeys.filter((key) => wantedPages.has(pathOf(key))).length;

    const tafseerPrefix = `/api/tafseer/${locale}/`;
    let tafseerDone = 0;
    const audioAyat = new Map<number, number>();

    for (const key of dataKeys) {
      const path = pathOf(key);
      if (path.startsWith(tafseerPrefix) && TAFSEER_SURAH.test(path)) tafseerDone += 1;

      const audio = AUDIO_FILE.exec(path);
      if (audio) {
        const surah = Number(audio[1]);
        audioAyat.set(surah, (audioAyat.get(surah) ?? 0) + 1);
      }
    }

    return {
      quranPages: { done: pagesDone, total: wantedPages.size },
      tafseerSurahs: { done: tafseerDone, total: index.surahs.length },
      audioAyat,
    };
  }

  async downloadQuran(locale: string, index: OfflineIndex, translationId: string | null, options?: DownloadOptions) {
    const pages = await caches.open(pageCacheName(this.appVersion));
    const result = await runPack(quranPageUrls(locale, index.surahs), pages, options);
    if (!translationId || result.aborted) return result;

    // The reader's chosen translation, so it shows offline too.
    const data = await caches.open(DATA_CACHE);
    return runPack(translationUrls(this.dataBaseUrl, translationId, index.surahs), data, options);
  }

  async downloadTafseer(locale: string, index: OfflineIndex, options?: DownloadOptions) {
    return runPack(tafseerUrls(locale, index.surahs), await caches.open(DATA_CACHE), options);
  }

  async downloadAudio(surahs: OfflineSurah[], options?: DownloadOptions) {
    const urls = surahs.flatMap((surah) => audioUrls(this.dataBaseUrl, surah));
    return runPack(urls, await caches.open(DATA_CACHE), options);
  }

  async removeTafseer() {
    const cache = await caches.open(DATA_CACHE);
    const keys = await cache.keys();
    await deleteKeys(cache, keys.filter((key) => pathOf(key).startsWith("/api/tafseer/")));
  }

  async removeAudio(surahNumbers?: number[]) {
    const wanted = surahNumbers ? new Set(surahNumbers) : null;
    const cache = await caches.open(DATA_CACHE);
    const keys = await cache.keys();

    const matches = keys.filter((key) => {
      const path = pathOf(key);
      const audio = AUDIO_FILE.exec(path);
      if (audio) return !wanted || wanted.has(Number(audio[1]));

      const timings = /\/quran\/timings\/(\d+)\.json$/.exec(path);
      return Boolean(timings) && (!wanted || wanted.has(Number(timings![1])));
    });

    await deleteKeys(cache, matches);
  }

  async requestPersistence() {
    try {
      await navigator.storage?.persist?.();
    } catch {
      // Not offered (e.g. some private modes): downloads still work, they are just evictable.
    }
  }

  async estimate() {
    try {
      const { usage = 0, quota = 0 } = (await navigator.storage?.estimate?.()) ?? {};
      return quota > 0 ? { usage, quota } : null;
    } catch {
      return null;
    }
  }
}
