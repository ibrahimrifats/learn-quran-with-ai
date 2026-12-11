import { BUILD_ID } from "@/config/build";
import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { loadBrowserSupabase } from "@/lib/supabase/browser";

import { CacheApiOfflineStore } from "./adapters/cache-api-offline-store";
import { HttpSurahTafseerSource } from "./adapters/http-surah-tafseer";
import { SupabaseAccount } from "./adapters/supabase-account";
import { StaticAyahPreviewReader } from "./adapters/static-ayah-preview";
import { StaticRecitationTimingReader } from "./adapters/static-recitation-timings";
import type { AccountSyncPort, InvitePort } from "./ports/account-ports";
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
  /** Signed-in dashboard sync. Loads the Supabase code only when first used. */
  account: AccountSyncPort;
  invites: InvitePort;
}

const supabaseAccount = new SupabaseAccount(loadBrowserSupabase);

export const clientServices: ClientServices = {
  recitationTimings: new StaticRecitationTimingReader(QURAN_DATA_PUBLIC_URL),
  surahTafseer: new HttpSurahTafseerSource(),
  offline: new CacheApiOfflineStore(BUILD_ID, QURAN_DATA_PUBLIC_URL),
  ayahPreview: new StaticAyahPreviewReader(QURAN_DATA_PUBLIC_URL),
  account: supabaseAccount,
  invites: supabaseAccount,
};
