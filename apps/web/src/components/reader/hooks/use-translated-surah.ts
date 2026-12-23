"use client";

import { useEffect, useMemo, useState } from "react";

import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { translationCredit } from "@/lib/quran-data/translation-format";
import type { SurahDetail } from "@/types/quran";
import type { TranslationSurahFile } from "@/types/translation";

interface LoadedTranslation {
  key: string;
  file: TranslationSurahFile;
}

/**
 * The server sends each surah with its language's default translation, so
 * the page is the same for everyone and cacheable. Readers who picked a
 * different translation in Settings get it here: one small JSON file
 * (one surah of one translation) straight from the CDN.
 *
 * Any failure keeps the default translation on screen.
 */
export function useTranslatedSurah(surah: SurahDetail, preferredId: string | null): SurahDetail {
  const wantsOther = preferredId !== null && preferredId !== surah.translationId;
  const key = `${preferredId}/${surah.number}`;
  const [loaded, setLoaded] = useState<LoadedTranslation | null>(null);

  useEffect(() => {
    if (!wantsOther) return;
    const controller = new AbortController();

    const relative = `translations/${preferredId}/${surah.number}.json`;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
    const fallbackUrl =
      QURAN_DATA_PUBLIC_URL === "/quran" && supabaseUrl
        ? `${supabaseUrl}/storage/v1/object/public/quran/${relative}`
        : null;

    fetch(`${QURAN_DATA_PUBLIC_URL}/${relative}`, { signal: controller.signal })
      .then((response) => {
        if (response.ok) return response.json() as Promise<TranslationSurahFile>;
        if (response.status === 404 && fallbackUrl) {
          return fetch(fallbackUrl, { signal: controller.signal }).then((r) =>
            r.ok ? (r.json() as Promise<TranslationSurahFile>) : null,
          );
        }
        return null;
      })
      .then((file) => file && setLoaded({ key, file }))
      .catch(() => {
        // Offline, aborted or missing file: the default translation stays.
      });

    return () => controller.abort();
  }, [wantsOther, preferredId, surah.number, key]);

  const file = wantsOther && loaded?.key === key ? loaded.file : null;

  // Memoised: a new surah object on every render would give every ayah row a
  // new `ayah` prop and defeat its memo.
  return useMemo(() => {
    if (!file || !preferredId) return surah;

    const translatedByAyah = new Map(file.ayat.map((ayah) => [ayah.ayah, ayah]));
    return {
      ...surah,
      translationId: preferredId,
      translationSource: translationCredit(file),
      ayat: surah.ayat.map((ayah) => {
        const translated = translatedByAyah.get(ayah.number);
        return translated ? { ...ayah, translation: translated.text, footnotes: translated.footnotes } : ayah;
      }),
    };
  }, [file, preferredId, surah]);
}
