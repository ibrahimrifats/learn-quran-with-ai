import type { OfflineSurah } from "@/lib/offline/pack-urls";
import type { PackProgress, PackResult } from "@/lib/offline/run-pack";
import type { TafseerRange } from "@/lib/quran-data/tafseer-compact";

import type { TafseerSourceInfo } from "./quran-ports";

export type { OfflineSurah, PackProgress, PackResult };

/** What the downloader needs to plan, from /api/offline/{locale}. */
export interface OfflineIndex {
  surahs: OfflineSurah[];
  /** Null when no tafseer exists for this language (or its English fallback). */
  tafseer: { bytes: number; languageCode: string } | null;
}

export interface DownloadOptions {
  signal?: AbortSignal;
  onProgress?: (progress: PackProgress) => void;
  /** Parallel downloads; the default suits a download the reader asked for. */
  concurrency?: number;
  /** Awaited before each file, so a background pack can yield to the reader. */
  beforeEach?: () => Promise<void>;
}

/** What is on the device now, counted from Cache Storage. */
export interface OfflineStatus {
  /** Surah pages of this language that open offline. */
  quranPages: { done: number; total: number };
  tafseerSurahs: { done: number; total: number };
  /** Ayat downloaded per surah number; a surah is complete at its ayahCount. */
  audioAyat: Map<number, number>;
}

/**
 * The reader's downloads: the Quran in their language (automatic, in the
 * background), plus tafseer and recitation audio on request. Browser only.
 */
export interface OfflineStore {
  isSupported(): boolean;
  index(locale: string): Promise<OfflineIndex>;
  /** Download size of each surah's recitation, index 0 = surah 1. */
  audioSizes(): Promise<number[]>;
  status(locale: string, index: OfflineIndex): Promise<OfflineStatus>;

  downloadQuran(locale: string, index: OfflineIndex, translationId: string | null, options?: DownloadOptions): Promise<PackResult>;
  downloadTafseer(locale: string, index: OfflineIndex, options?: DownloadOptions): Promise<PackResult>;
  downloadAudio(surahs: OfflineSurah[], options?: DownloadOptions): Promise<PackResult>;

  removeTafseer(): Promise<void>;
  /** Removes the given surahs' audio, or all audio when none are given. */
  removeAudio(surahNumbers?: number[]): Promise<void>;

  /** Asks the browser not to evict downloads under storage pressure. */
  requestPersistence(): Promise<void>;
  estimate(): Promise<{ usage: number; quota: number } | null>;
}

/** One surah's tafseer for the reader's sheet; served from the device once downloaded. */
export interface SurahTafseerSource {
  /** `sourceId`: a tafseer the reader chose (needs internet); null for the language's own. */
  load(locale: string, slug: string, sourceId: string | null): Promise<TafseerRange[]>;
  /** Every tafseer to choose from (needs internet). */
  sources(): Promise<TafseerSourceInfo[]>;
}
