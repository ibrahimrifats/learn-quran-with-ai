"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { clientServices } from "@/data/client-services";
import type { OfflineIndex, OfflineStatus, OfflineSurah } from "@/data/ports/offline-ports";
import { downloadActivity, type DownloadKind } from "@/lib/offline/download-activity";
import { scheduleIdleTask } from "@/lib/offline/idle-task";
import { removeTajweedModel, tajweedModelBytes } from "@/lib/pronunciation/tajweedformer-model";

export interface OfflineOverview {
  index: OfflineIndex;
  audioSizes: number[];
  status: OfflineStatus;
  storage: { usage: number; quota: number } | null;
}

const offline = clientServices.offline;

/** The plan (surahs, sizes) is the same all visit; ask once per language. A failure is not kept. */
const plans = new Map<string, Promise<Pick<OfflineOverview, "index" | "audioSizes">>>();

function planFor(locale: string) {
  let plan = plans.get(locale);
  if (!plan) {
    plan = Promise.all([offline.index(locale), offline.audioSizes()]).then(([index, audioSizes]) => ({ index, audioSizes }));
    plans.set(locale, plan);
    plan.catch(() => plans.delete(locale));
  }
  return plan;
}

/** What the section shows, counted from the device now. */
async function loadOverview(locale: string): Promise<OfflineOverview> {
  const { index, audioSizes } = await planFor(locale);
  const [status, storage] = await Promise.all([offline.status(locale, index), offline.estimate()]);
  return { index, audioSizes, status, storage };
}

/**
 * Everything the "Offline & storage" section shows, and its actions. The
 * plan (index, audio sizes) loads once; what is on the device is recounted
 * after every download or delete, so the numbers are never stale.
 */
export function useOfflineOverview(locale: string) {
  const activity = useSyncExternalStore(downloadActivity.subscribe, downloadActivity.read, () => downloadActivity.serverSnapshot);
  const [overview, setOverview] = useState<OfflineOverview | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  /** Model bytes: undefined while asking, null when the AI is not configured. */
  const [modelBytes, setModelBytes] = useState<number | null | undefined>(undefined);
  const [failedKinds, setFailedKinds] = useState<ReadonlySet<DownloadKind>>(new Set());
  const [isSupported] = useState(() => offline.isSupported());

  const refresh = useCallback(
    () =>
      loadOverview(locale)
        .then(setOverview)
        .catch(() => setHasFailed(true)),
    [locale],
  );

  // Recount on mount and whenever a download starts or ends, at idle: the
  // count walks every cached request (Cache Storage keys()), and a tap that
  // starts a download must paint before that work runs.
  const runningKinds = Object.keys(activity).sort().join();
  useEffect(() => {
    if (!isSupported) return;
    let isActive = true;

    const cancel = scheduleIdleTask(() => {
      loadOverview(locale)
        .then((next) => isActive && setOverview(next))
        .catch(() => isActive && setHasFailed(true));
    }, 1000);

    return () => {
      isActive = false;
      cancel();
    };
  }, [isSupported, locale, runningKinds]);

  useEffect(() => {
    tajweedModelBytes()
      .then(setModelBytes)
      .catch(() => setModelBytes(null));
  }, []);

  const download = useCallback(
    async (kind: Exclude<DownloadKind, "quran">, surahs?: OfflineSurah[]) => {
      if (!overview) return;
      await offline.requestPersistence();

      const result = await downloadActivity.run(kind, (options) =>
        kind === "tafseer"
          ? offline.downloadTafseer(locale, overview.index, options)
          : offline.downloadAudio(surahs ?? overview.index.surahs, options),
      );

      setFailedKinds((current) => {
        const next = new Set(current);
        if (result && result.failed > 0) next.add(kind);
        else next.delete(kind);
        return next;
      });
    },
    [locale, overview],
  );

  const removeTafseer = useCallback(async () => {
    await offline.removeTafseer();
    await refresh();
  }, [refresh]);

  const removeAudio = useCallback(
    async (surahNumbers?: number[]) => {
      await offline.removeAudio(surahNumbers);
      await refresh();
    },
    [refresh],
  );

  const removeModel = useCallback(async () => {
    await removeTajweedModel();
    setModelBytes(await tajweedModelBytes().catch(() => 0));
    await refresh();
  }, [refresh]);

  return {
    isSupported,
    hasFailed,
    overview,
    activity,
    failedKinds,
    modelBytes,
    download,
    stop: downloadActivity.stop,
    removeTafseer,
    removeAudio,
    removeModel,
  };
}

export type OfflineOverviewState = ReturnType<typeof useOfflineOverview>;
