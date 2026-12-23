import "server-only";

import { getSurahIndex } from "@/lib/quran-data/surah-index";
import { loadSourceSurah, loadSurahTafseer, loadTafseerCoverage, loadTafseerLanguages, loadTafseerSources } from "@/lib/quran-data/tafseer-source";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getDefaultTranslationId,
  getIndopakWords,
  getSurahAyat,
  getSurahNames,
  getTranslationManifest,
} from "@/lib/quran-data/translation-loader";

import { HybridLeaderboardReader } from "./adapters/hybrid-leaderboard-reader";
import { SupabaseAdminReader } from "./adapters/supabase-admin-reader";
import { QuranScriptureReader } from "./adapters/quran-scripture-reader";
import { QuranSurahCatalog } from "./adapters/quran-surah-catalog";
import { StaticLanguageCatalog } from "./adapters/static-catalogs";
import { NoTafseerReader, SourcedTafseerReader } from "./adapters/tafseer-readers";
import { MOCK_LANGUAGES } from "./mock/languages";
import type { AdminStatsReader } from "./ports/admin-ports";
import type { LeaderboardReader } from "./ports/leaderboard-ports";
import type { LanguageCatalog, ScriptureReader, SurahCatalog, TafseerReader, TranslationSource } from "./ports/quran-ports";

/**
 * Composition root: the ONE place that decides which implementation backs
 * each port. Pages use `services.surahs.list(...)` and never know whether the
 * data comes from files, Supabase or a future API.
 *
 * To add a feature (e.g. the planned dictionary): implement its port from
 * ./ports/planned-ports.ts in ./adapters, then add one line below. Nothing
 * else changes (Open/Closed principle).
 */
export interface Services {
  languages: LanguageCatalog;
  surahs: SurahCatalog;
  scripture: ScriptureReader;
  tafseer: TafseerReader;
  translations: TranslationSource;
  leaderboard: LeaderboardReader;
  /** Null without a secret key. Only use after requireAdmin(). */
  admin: AdminStatsReader | null;
  // Planned: wordByWord: WordByWordReader; dictionary: Dictionary; verbs: VerbConjugator;
}

function createServices(): Services {
  // Surah index from Supabase (built-in fallback); names and ayat from
  // Supabase Storage or public/quran. All cached with "use cache".
  const surahs = new QuranSurahCatalog({ loadIndex: getSurahIndex, loadNames: getSurahNames });

  const translations: TranslationSource = {
    defaultTranslationId: getDefaultTranslationId,
    loadAyat: getSurahAyat,
    list: async () => (await getTranslationManifest()).translations,
  };

  return {
    languages: new StaticLanguageCatalog(MOCK_LANGUAGES),
    surahs,
    scripture: new QuranScriptureReader(surahs, translations, getIndopakWords),
    // Tafseer from the database; none until rows are added ("coming soon").
    tafseer: isSupabaseConfigured
      ? new SourcedTafseerReader(surahs, loadSurahTafseer, loadTafseerLanguages, loadTafseerCoverage, {
          list: loadTafseerSources,
          surah: loadSourceSurah,
        })
      : new NoTafseerReader(),
    translations,
    // Temporary: keep /leaderboard on local preview data without querying Supabase.
    leaderboard: new HybridLeaderboardReader({ loadLiveAudience: async () => null }),
    admin: createAdminReader(),
  };
}

function createAdminReader(): AdminStatsReader | null {
  const client = getAdminSupabase();
  return client ? new SupabaseAdminReader(client) : null;
}

export const services: Services = createServices();
