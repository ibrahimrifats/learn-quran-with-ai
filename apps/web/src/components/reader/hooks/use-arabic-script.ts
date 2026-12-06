"use client";

import { useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { resolveScript, type ArabicScript, type IndopakSurahFile } from "@/lib/reader/arabic-script";

interface LoadedWords {
  surah: number;
  words: string[][];
}

/**
 * The script the reader shows and, for IndoPak, its words (same indexes as
 * the Uthmani words, so recitation marks still land on the right word).
 *
 * The server already sends IndoPak words where that is the language's default
 * (`serverWords`), so those pages paint in IndoPak at once. A reader who
 * picked the other script gets it here: one small JSON file per surah. Until
 * it arrives, and if it fails, the Uthmani text stays, in its own font.
 */
export function useArabicScript(surahNumber: number, serverWords: string[][] | null, chosen: ArabicScript | null) {
  const locale = useCurrentLocale();
  const script = resolveScript(chosen, locale);
  const needsFetch = script === "indopak" && !serverWords;
  const [loaded, setLoaded] = useState<LoadedWords | null>(null);

  useEffect(() => {
    if (!needsFetch) return;
    const controller = new AbortController();

    fetch(`${QURAN_DATA_PUBLIC_URL}/arabic-indopak/${surahNumber}.json`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<IndopakSurahFile>) : null))
      .then((file) => file && setLoaded({ surah: surahNumber, words: file.ayat.map((ayah) => ayah.words) }))
      .catch(() => {
        // Offline, aborted or missing: the Uthmani text stays.
      });

    return () => controller.abort();
  }, [needsFetch, surahNumber]);

  if (script === "uthmani") return { script, words: null };
  const words = serverWords ?? (loaded?.surah === surahNumber ? loaded.words : null);
  return words ? { script, words } : { script: "uthmani" as const, words: null };
}
