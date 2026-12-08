"use client";

import { useCallback, useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { loadPublicJson } from "@/lib/quran-data/public-json";
import { formatTranslationName, stripFootnoteMarkers } from "@/lib/quran-data/translation-format";
import { translationForLocale } from "@/lib/reader/reader-settings";
import type { CardVerse } from "@/lib/verse-cards/card-types";
import type { ArabicSurahFile, TranslationManifest, TranslationSurahFile } from "@/types/translation";

export interface CardSurah {
  number: number;
  nameTransliterated: string;
  nameArabic: string;
  ayahCount: number;
}

export type CardVerseState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; verse: CardVerse; translationName: string };

interface Loaded {
  key: string;
  state: CardVerseState;
}

/**
 * The chosen ayah for the cards: the exact Arabic from our data and the
 * reader's translation (their choice in Settings, else this language's
 * default). Two small files per surah, cached for the visit, so moving to
 * the next ayah needs no new request.
 */
export function useCardVerse(surah: CardSurah | null, ayah: number, defaultTranslationId: string) {
  const locale = useCurrentLocale();
  const translationId = translationForLocale(useReaderSettings().settings, locale) ?? defaultTranslationId;
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${surah?.number}:${ayah}/${translationId}/${attempt}`;

  useEffect(() => {
    if (!surah) return;
    let isCurrent = true;

    Promise.all([
      loadPublicJson<ArabicSurahFile>(`arabic/${surah.number}.json`),
      loadPublicJson<TranslationSurahFile>(`translations/${translationId}/${surah.number}.json`),
      loadPublicJson<TranslationManifest>("manifest.json"),
    ])
      .then(([arabic, translation, manifest]) => {
        if (!isCurrent) return;
        const arabicText = arabic?.ayat.find((entry) => entry.ayah === ayah)?.text;
        if (!arabicText) return setLoaded({ key, state: { status: "failed" } });

        const translationText = translation?.ayat.find((entry) => entry.ayah === ayah)?.text ?? "";
        const languageCode = manifest?.translations.find((entry) => entry.id === translationId)?.languageCode ?? "en";
        setLoaded({
          key,
          state: {
            status: "ready",
            translationName: translation ? formatTranslationName(translationId) : "",
            verse: {
              surah: surah.number,
              ayah,
              arabic: arabicText,
              translation: stripFootnoteMarkers(translationText),
              translationLanguage: languageCode,
              surahEn: surah.nameTransliterated,
              surahAr: `سورة ${surah.nameArabic}`,
            },
          },
        });
      })
      .catch(() => isCurrent && setLoaded({ key, state: { status: "failed" } }));

    return () => {
      isCurrent = false;
    };
  }, [surah, ayah, translationId, key]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  const state: CardVerseState = loaded?.key === key ? loaded.state : { status: "loading" };
  return { state, retry };
}
