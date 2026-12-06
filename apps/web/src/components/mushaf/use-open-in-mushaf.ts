"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { routes } from "@/config/site-navigation";
import { clientServices } from "@/data/client-services";
import { withLocale } from "@/lib/locale-path";
import { defaultMushafFor } from "@/lib/mushaf/mushaf-config";

/**
 * Opens the reader's mushaf (Settings › Mushaf, or the language's default)
 * at the page that holds an ayah, with that ayah marked ("#2:255").
 *
 * The page lookup (index.json, ~15 KB compressed) is fetched only on the
 * first use and then kept, so the reader page itself stays light.
 */
export function useOpenInMushaf() {
  const router = useRouter();
  const locale = useCurrentLocale();
  const { settings } = useReaderSettings();
  const mushaf = settings.mushaf ?? defaultMushafFor(locale);

  return useCallback(
    async (surah: number, ayah = 1) => {
      const index = await clientServices.mushaf.getIndex(mushaf);
      const page = index?.ayahPage[`${surah}:${ayah}`] ?? index?.surahStart[String(surah)] ?? 1;
      router.push(`${withLocale(locale, routes.mushafPage(mushaf, page))}#${surah}:${ayah}`);
    },
    [locale, mushaf, router],
  );
}
