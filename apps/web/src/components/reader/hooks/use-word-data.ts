"use client";

import { useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { loadPublicJson as loadJson } from "@/lib/quran-data/public-json";
import { resolveGlossLanguage, wordsByAyah } from "@/lib/reader/word-data";
import type { WordDataManifest, WordValuesFile } from "@/types/word";

interface WordDataOptions {
  surahNumber: number;
  ayahNumbers: readonly number[];
  showTransliteration: boolean;
  showWordByWord: boolean;
  glossLanguage: string | null;
}

interface Loaded {
  key: string;
  values: (string | null)[][];
}

export interface WordData {
  /** Per ayah, per word; null until loaded, when off, or when unavailable. */
  transliteration: (string | null)[][] | null;
  glosses: (string | null)[][] | null;
}

/**
 * Transliteration and word meanings for the reader, fetched only when the
 * reader turns them on (both are off by default). The surah page itself stays
 * the same cached HTML for everyone: none of this is sent by the server.
 * Any failure (offline, missing file) simply shows nothing extra.
 */
export function useWordData({ surahNumber, ayahNumbers, showTransliteration, showWordByWord, glossLanguage }: WordDataOptions): WordData {
  const locale = useCurrentLocale();
  const [transliteration, setTransliteration] = useState<Loaded | null>(null);
  const [glosses, setGlosses] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!showTransliteration) return;
    let isCurrent = true;
    loadJson<WordValuesFile>(`words/transliteration/${surahNumber}.json`)
      .then((file) => isCurrent && file && setTransliteration({ key: `${surahNumber}`, values: wordsByAyah(file, ayahNumbers) }))
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [showTransliteration, surahNumber, ayahNumbers]);

  useEffect(() => {
    if (!showWordByWord) return;
    let isCurrent = true;
    loadJson<WordDataManifest>("words/manifest.json")
      .then(async (manifest) => {
        const language = resolveGlossLanguage(glossLanguage, locale, manifest);
        const key = `${language}/${surahNumber}`;
        const file = await loadJson<WordValuesFile>(`words/gloss/${key}.json`);
        if (!isCurrent || !file) return;
        setGlosses({ key, values: wordsByAyah(file, ayahNumbers) });
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [showWordByWord, glossLanguage, locale, surahNumber, ayahNumbers]);

  return {
    transliteration: showTransliteration && transliteration?.key === `${surahNumber}` ? transliteration.values : null,
    // While another language loads, the previous one stays: no flash of empty words.
    glosses: showWordByWord && glosses?.key.endsWith(`/${surahNumber}`) ? glosses.values : null,
  };
}

/** The languages that have word meanings, for the settings picker; loaded once it is shown. */
export function useWordGlossLanguages(enabled: boolean): string[] {
  const [languages, setLanguages] = useState<string[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let isCurrent = true;
    loadJson<WordDataManifest>("words/manifest.json")
      .then((manifest) => isCurrent && manifest && setLanguages(manifest.glosses.map((gloss) => gloss.languageCode)))
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [enabled]);

  return languages;
}
