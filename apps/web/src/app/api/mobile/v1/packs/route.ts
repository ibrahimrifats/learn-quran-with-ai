import type { NextRequest } from "next/server";

import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { SITE_URL } from "@/config/site-url";
import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
} from "@/lib/mobile/mobile-guard";
import {
  buildMobilePacksCatalog,
  type AudioSizesManifest,
  type TafseerPackManifest,
  type TranslationManifest,
  type WordsManifest,
} from "@/lib/mobile/packs-catalog";
import { quranDataSource } from "@/lib/quran-data/data-source";
import { getAdminSupabase } from "@/lib/supabase/admin";

const DEFAULT_AUDIO_BASE = "https://everyayah.com/data/Alafasy_128kbps";

function absoluteDataBaseUrl(): string {
  if (QURAN_DATA_PUBLIC_URL.startsWith("http://") || QURAN_DATA_PUBLIC_URL.startsWith("https://")) {
    return QURAN_DATA_PUBLIC_URL;
  }
  return `${SITE_URL}${QURAN_DATA_PUBLIC_URL.startsWith("/") ? "" : "/"}${QURAN_DATA_PUBLIC_URL}`;
}

export async function GET(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "read",
    requireAppToken: true,
    userAuth: "none",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const [translationsManifest, wordsManifest, audioSizesManifest, tafseerManifest] =
    await Promise.all([
      quranDataSource.readJson<TranslationManifest>("manifest.json").catch(() => null),
      quranDataSource.readJson<WordsManifest>("words/manifest.json").catch(() => null),
      quranDataSource.readJson<AudioSizesManifest>("audio-sizes.json").catch(() => null),
      quranDataSource.readJson<TafseerPackManifest>("tafseer/manifest.json").catch(() => null),
    ]);

  const dataBaseUrl = absoluteDataBaseUrl();
  const audioBaseUrl = (process.env.NEXT_PUBLIC_RECITATION_BASE_URL || DEFAULT_AUDIO_BASE).replace(
    /\/+$/,
    "",
  );

  const packs = buildMobilePacksCatalog({
    dataBaseUrl,
    audioBaseUrl,
    translationsManifest,
    wordsManifest,
    audioSizesManifest,
    tafseerManifest,
  });

  if (packs.length === 0) {
    return mobileError(503, "packs_unavailable");
  }

  return mobileJson({
    dataBaseUrl,
    audioBaseUrl,
    packs,
  });
}
