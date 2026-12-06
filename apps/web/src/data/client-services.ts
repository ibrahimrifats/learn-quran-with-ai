import { BUILD_ID } from "@/config/build";
import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";

import { CacheApiOfflineStore } from "./adapters/cache-api-offline-store";
import { HttpSurahTafseerSource } from "./adapters/http-surah-tafseer";
import { fetchJsonLoader, StaticMushafReader } from "./adapters/static-mushaf-reader";
import { StaticAyahPreviewReader } from "./adapters/static-ayah-preview";
import { StaticRecitationTimingReader } from "./adapters/static-recitation-timings";
import type { MushafReader } from "./ports/mushaf-ports";
import type { OfflineStore, SurahTafseerSource } from "./ports/offline-ports";
import type { RecitationTimingReader } from "./ports/recitation-ports";
import type { AyahPreviewReader } from "./ports/search-ports";

/**
 * Browser-side composition root: the client twin of services.ts (which is
 * server-only). Data that is loaded only after a reader acts (pressing play,
 * opening tafseer, downloading for offline) is wired here, so components
 * still depend on a port, never on fetch or the Cache API.
 */
export interface ClientServices {
  recitationTimings: RecitationTimingReader;
  surahTafseer: SurahTafseerSource;
  offline: OfflineStore;
  ayahPreview: AyahPreviewReader;
  /** Neighbouring mushaf pages, preloaded so a page flip is instant. */
  mushaf: MushafReader;
}

export const clientServices: ClientServices = {
  recitationTimings: new StaticRecitationTimingReader(QURAN_DATA_PUBLIC_URL),
  surahTafseer: new HttpSurahTafseerSource(),
  offline: new CacheApiOfflineStore(BUILD_ID, QURAN_DATA_PUBLIC_URL),
  ayahPreview: new StaticAyahPreviewReader(QURAN_DATA_PUBLIC_URL),
  mushaf: new StaticMushafReader(fetchJsonLoader(QURAN_DATA_PUBLIC_URL)),
};
