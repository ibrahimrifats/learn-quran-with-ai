"use client";

import { useEffect } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { pronunciationConfig } from "@/config/pronunciation";
import { clientServices } from "@/data/client-services";
import { downloadActivity } from "@/lib/offline/download-activity";

/** Remembers the last pack that finished, so a complete pack costs nothing on later visits. */
const DONE_KEY = "noor-offline-pack";

/** Wait this long after load at most, even on a busy page. */
const IDLE_TIMEOUT_MS = 5000;

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

/** Data Saver on, or a 2G connection: leave the reader's bandwidth alone. */
function isConstrained() {
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  return Boolean(connection?.saveData) || /2g/.test(connection?.effectiveType ?? "");
}

function readDoneKey() {
  try {
    return window.localStorage.getItem(DONE_KEY);
  } catch {
    return null;
  }
}

function writeDoneKey(value: string) {
  try {
    window.localStorage.setItem(DONE_KEY, value);
  } catch {
    // Storage disabled: the pack just checks its (cached) files again next visit.
  }
}

/**
 * Makes the whole Quran readable offline in the reader's language, without
 * asking and without getting in the way: after the page is idle, it caches
 * all 114 surah pages (and the chosen translation) two files at a time.
 *
 * Resumable: an interrupted pack continues next visit (runPack skips what is
 * cached). A new app version, language or translation is a new pack key, so
 * it runs again; unchanged surahs are re-fetched only when their page cache
 * was replaced by the update. Renders nothing.
 */
export function OfflinePackStarter() {
  const locale = useCurrentLocale();
  const { translationId } = useReaderSettings().settings;

  useEffect(() => {
    // In development no service worker runs (see ServiceWorkerRegister).
    if (process.env.NODE_ENV !== "production") return;

    const offline = clientServices.offline;
    if (!offline.isSupported()) return;

    const packKey = [pronunciationConfig.appVersion, locale, translationId ?? ""].join("|");
    if (readDoneKey() === packKey) return;

    let isCancelled = false;

    const start = async () => {
      // Only once a worker exists to serve the pages from the cache later.
      await navigator.serviceWorker.ready;
      if (isCancelled || !navigator.onLine || isConstrained()) return;

      const index = await offline.index(locale);
      if (isCancelled) return;

      const result = await downloadActivity.run("quran", (options) =>
        offline.downloadQuran(locale, index, translationId, options),
      );
      if (result && !result.aborted && result.failed === 0) writeDoneKey(packKey);
    };

    const run = () => void start().catch(() => {
      // Offline or the index failed: try again on the next visit.
    });

    const stop = () => downloadActivity.stop("quran");
    window.addEventListener("offline", stop);

    const idle = window.requestIdleCallback
      ? { id: window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS }), cancel: window.cancelIdleCallback }
      : { id: window.setTimeout(run, IDLE_TIMEOUT_MS), cancel: window.clearTimeout };

    return () => {
      isCancelled = true;
      idle.cancel(idle.id);
      window.removeEventListener("offline", stop);
      stop();
    };
  }, [locale, translationId]);

  return null;
}
