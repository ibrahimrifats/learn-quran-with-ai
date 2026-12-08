"use client";

import { useCallback, useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { loadPublicJson } from "@/lib/quran-data/public-json";
import { resolveSurahInfoLanguage } from "@/lib/reader/surah-info";
import type { SurahInfoFile, SurahInfoManifest } from "@/types/tadabbur";

export type SurahInfoState =
  | { status: "loading" }
  | { status: "failed" }
  /** No introductions are published yet (no manifest): show "coming soon", not an error. */
  | { status: "unavailable" }
  | { status: "ready"; info: SurahInfoFile; isFallback: boolean };

interface Loaded {
  key: string;
  state: SurahInfoState;
}

/**
 * The surah's introduction for the Tadabbur sheet, loaded only once the
 * sheet opens. Files follow data/schemas/surah-info*.schema.json.
 */
export function useSurahInfo(surahNumber: number, isNeeded: boolean) {
  const locale = useCurrentLocale();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${locale}/${surahNumber}/${attempt}`;

  useEffect(() => {
    if (!isNeeded) return;
    let isCurrent = true;

    loadPublicJson<SurahInfoManifest>("surah-info/manifest.json")
      .then(async (manifest) => {
        if (!manifest) return isCurrent && setLoaded({ key, state: { status: "unavailable" } });
        const language = resolveSurahInfoLanguage(locale, surahNumber, manifest);
        const info = await loadPublicJson<SurahInfoFile>(`surah-info/${language}/${surahNumber}.json`);
        if (!isCurrent) return;
        setLoaded({ key, state: info ? { status: "ready", info, isFallback: language !== locale } : { status: "unavailable" } });
      })
      .catch(() => isCurrent && setLoaded({ key, state: { status: "failed" } }));

    return () => {
      isCurrent = false;
    };
  }, [isNeeded, locale, surahNumber, key]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const state: SurahInfoState = loaded?.key === key ? loaded.state : { status: "loading" };
  return { state, retry };
}
