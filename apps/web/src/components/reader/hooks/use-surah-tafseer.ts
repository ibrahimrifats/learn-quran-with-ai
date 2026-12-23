"use client";

import { useEffect, useMemo, useState } from "react";

import { clientServices } from "@/data/client-services";
import { tafseerByAyah, type TafseerRange } from "@/lib/quran-data/tafseer-compact";
import type { Tafseer } from "@/types/quran";

export type SurahTafseerStatus = "idle" | "loading" | "ready" | "failed";

type Loaded = { key: string; ranges: TafseerRange[] } | { key: string; failed: true };

/**
 * A surah's tafseer, loaded the first time the reader opens it rather than
 * with the page: most visits never open tafseer, and for long surahs it was
 * the largest part of the page's data. Downloaded tafseer comes from the
 * device through the service worker, so it is instant and works offline.
 */
export function useSurahTafseer(locale: string, slug: string, sourceId: string | null, isWanted: boolean) {
  const key = `${sourceId ?? locale}/${slug}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [attempt, setAttempt] = useState(0);
  const isCurrent = loaded?.key === key;

  useEffect(() => {
    if (!isWanted || isCurrent) return;
    let isActive = true;

    clientServices.surahTafseer
      .load(locale, slug, sourceId)
      .then((ranges) => isActive && setLoaded({ key, ranges }))
      .catch(() => isActive && setLoaded({ key, failed: true }));

    return () => {
      isActive = false;
    };
  }, [isWanted, isCurrent, locale, slug, sourceId, key, attempt]);

  const ranges = isCurrent && "ranges" in loaded ? loaded.ranges : null;
  const byAyah = useMemo<Map<number, Tafseer> | null>(() => (ranges ? tafseerByAyah(ranges) : null), [ranges]);

  let status: SurahTafseerStatus = "idle";
  if (byAyah) status = "ready";
  else if (isCurrent) status = "failed";
  else if (isWanted) status = "loading";

  const retry = () => {
    setLoaded(null);
    setAttempt((value) => value + 1);
  };

  return { byAyah, status, retry };
}
