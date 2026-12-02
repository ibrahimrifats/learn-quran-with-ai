"use client";

import { useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useLanguage } from "@/components/providers/language-provider";
import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { buildTranslationOptions, type TranslationOption } from "@/lib/reader/translation-options";
import type { TranslationManifest } from "@/types/translation";

// One request per visit, shared by every caller (and cached by the CDN).
let manifestRequest: Promise<TranslationManifest | null> | null = null;

function loadManifest() {
  manifestRequest ??= fetch(`${QURAN_DATA_PUBLIC_URL}/manifest.json`)
    .then((response) => (response.ok ? (response.json() as Promise<TranslationManifest>) : null))
    .catch(() => null);
  return manifestRequest;
}

/**
 * The 77 translations for the Settings picker, loaded only when Settings
 * opens. Sending them with every surah page would add weight to millions of
 * page views for a list most readers never open.
 */
export function useTranslationOptions(isNeeded: boolean): TranslationOption[] {
  const locale = useCurrentLocale();
  const { languages } = useLanguage();
  const [manifest, setManifest] = useState<TranslationManifest | null>(null);

  useEffect(() => {
    if (!isNeeded) return;
    let isCancelled = false;
    loadManifest().then((result) => {
      if (!isCancelled) setManifest(result);
    });
    return () => {
      isCancelled = true;
    };
  }, [isNeeded]);

  return manifest ? buildTranslationOptions(manifest.translations, languages, locale) : [];
}
