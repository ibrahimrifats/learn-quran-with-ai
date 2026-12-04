import { pronunciationConfig } from "@/config/pronunciation";
import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";

import { CacheApiOfflineStore } from "./adapters/cache-api-offline-store";
import { HttpSurahTafseerSource } from "./adapters/http-surah-tafseer";
import { StaticRecitationTimingReader } from "./adapters/static-recitation-timings";
import type { OfflineStore, SurahTafseerSource } from "./ports/offline-ports";
import type { RecitationTimingReader } from "./ports/recitation-ports";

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
}

export const clientServices: ClientServices = {
  recitationTimings: new StaticRecitationTimingReader(QURAN_DATA_PUBLIC_URL),
  surahTafseer: new HttpSurahTafseerSource(),
  offline: new CacheApiOfflineStore(pronunciationConfig.appVersion, QURAN_DATA_PUBLIC_URL),
};
