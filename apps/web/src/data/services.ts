import "server-only";

import { readMushafJson } from "@/lib/quran-data/mushaf-source";
import { getSurahIndex } from "@/lib/quran-data/surah-index";
import { loadSurahTafseer, loadTafseerLanguages } from "@/lib/quran-data/tafseer-source";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  formatTranslationName,
  getDefaultTranslationId,
  getSurahAyat,
  getSurahNames,
  getTranslationManifest,
} from "@/lib/quran-data/translation-loader";

import { SupabaseAdminReader } from "./adapters/supabase-admin-reader";
import { QuranScriptureReader } from "./adapters/quran-scripture-reader";
import { QuranSurahCatalog } from "./adapters/quran-surah-catalog";
import { StaticLanguageCatalog } from "./adapters/static-catalogs";
import { StaticMushafReader } from "./adapters/static-mushaf-reader";
import { NoTafseerReader, SourcedTafseerReader } from "./adapters/tafseer-readers";
import { MOCK_LANGUAGES } from "./mock/languages";
import type { AdminStatsReader } from "./ports/admin-ports";
import type { MushafReader } from "./ports/mushaf-ports";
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
  /** Printed mushaf pages (Madani, IndoPak) from static files. */
  mushaf: MushafReader;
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
    credit: (translationId) => `${formatTranslationName(translationId)} · QuranEnc.com`,
    list: async () => (await getTranslationManifest()).translations,
  };

  return {
    languages: new StaticLanguageCatalog(MOCK_LANGUAGES),
    surahs,
    scripture: new QuranScriptureReader(surahs, translations),
    // Tafseer from the database; none until rows are added ("coming soon").
    tafseer: isSupabaseConfigured ? new SourcedTafseerReader(surahs, loadSurahTafseer, loadTafseerLanguages) : new NoTafseerReader(),
    translations,
    mushaf: new StaticMushafReader(readMushafJson),
    admin: createAdminReader(),
  };
}

function createAdminReader(): AdminStatsReader | null {
  const client = getAdminSupabase();
  return client ? new SupabaseAdminReader(client) : null;
}

export const services: Services = createServices();
