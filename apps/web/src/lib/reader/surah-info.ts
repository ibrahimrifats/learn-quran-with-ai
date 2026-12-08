import type { SurahInfoManifest } from "@/types/tadabbur";

export const SURAH_INFO_FALLBACK = "en";

/**
 * The language to show a surah's introduction in: the app's language when it
 * has this surah, else English (which covers all 114; the build checks it).
 * Never a machine translation (INVARIANT 2).
 */
export function resolveSurahInfoLanguage(locale: string, surah: number, manifest: SurahInfoManifest | null): string {
  const language = manifest?.languages.find((entry) => entry.languageCode === locale);
  return language?.surahs.includes(surah) ? locale : SURAH_INFO_FALLBACK;
}
