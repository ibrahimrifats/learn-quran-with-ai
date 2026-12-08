"use client";

import { useCallback, useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useLanguage } from "@/components/providers/language-provider";
import { translationForLocale } from "@/lib/reader/reader-settings";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BUILD_ID } from "@/config/build";
import { clientServices } from "@/data/client-services";
import { useUiText } from "@/i18n/ui-text/client";
import { downloadActivity } from "@/lib/offline/download-activity";
import { scheduleIdleTask, waitForIdle } from "@/lib/offline/idle-task";
import { acceptLocale, declineLocale, decidePack, parseConsent, type PackConsent } from "@/lib/offline/pack-consent";

/** Remembers the last pack that finished, so a complete pack costs nothing on later visits. */
const DONE_KEY = "noor-offline-pack";
/** Which languages the reader said yes or no to (see pack-consent.ts). */
const CONSENT_KEY = "noor-offline-consent";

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

function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage disabled: the pack just checks its (cached) files again next visit.
  }
}

const readConsent = () => parseConsent(readStorage(CONSENT_KEY));
const writeConsent = (consent: PackConsent) => writeStorage(CONSENT_KEY, JSON.stringify(consent));

async function downloadPack(locale: string, translationId: string | null, packKey: string) {
  const offline = clientServices.offline;
  // Only once a worker exists to serve the pages from the cache later.
  await navigator.serviceWorker.ready;
  if (!navigator.onLine) return;

  const index = await offline.index(locale);
  // replace, not run: a pack still going for the previous language (or
  // translation) is stopped, so this one is never skipped.
  // One file at a time, each only once the browser is idle: the pack runs
  // while the reader browses, and their clicks must never queue behind it.
  const result = await downloadActivity.replace("quran", (options) =>
    offline.downloadQuran(locale, index, translationId, {
      ...options,
      concurrency: 1,
      beforeEach: () => waitForIdle(IDLE_TIMEOUT_MS),
    }),
  );
  if (result && !result.aborted && result.failed === 0) writeStorage(DONE_KEY, packKey);
}

/**
 * Makes the whole Quran readable offline in the reader's language: all 114
 * surah pages (Arabic and translation), one file at a time when the browser
 * is idle, which the service worker then opens instantly with no network.
 *
 * The first language (the install) downloads by itself once the page is
 * idle. Switching to another language asks first: "Download" fetches it now,
 * "Not now" leaves its pages loading from the internet. Resumable, and a new
 * app version re-caches accepted languages silently. Renders only the prompt.
 */
export function OfflinePackStarter() {
  const text = useUiText();
  const locale = useCurrentLocale();
  const { currentLanguage } = useLanguage();
  const translationId = translationForLocale(useReaderSettings().settings, locale);
  const [isAsking, setIsAsking] = useState(false);

  // The pages live in this build's page cache, so a new deploy needs them again.
  const packKey = [BUILD_ID, locale, translationId ?? ""].join("|");

  const start = useCallback(() => {
    void downloadPack(locale, translationId, packKey).catch(() => {
      // Offline or the index failed: try again on the next visit.
    });
  }, [locale, translationId, packKey]);

  useEffect(() => {
    // In development no service worker runs (see ServiceWorkerRegister).
    if (process.env.NODE_ENV !== "production") return;
    if (!clientServices.offline.isSupported() || readStorage(DONE_KEY) === packKey) return;

    const consent = readConsent();
    const decision = decidePack(consent, locale);
    // A pack still going for the previous language is no use in this one.
    if (decision !== "auto") downloadActivity.stop("quran");
    if (decision === "skip") return;

    if (decision === "ask") {
      // Once the page is idle, not as it loads: the dialog then never competes
      // with the reader's first paint or first taps.
      return scheduleIdleTask(() => setIsAsking(true), IDLE_TIMEOUT_MS);
    }

    writeConsent(acceptLocale(consent, locale));
    let isCancelled = false;
    const run = () => {
      if (!isCancelled && !isConstrained()) start();
    };

    const stop = () => downloadActivity.stop("quran");
    window.addEventListener("offline", stop);

    const cancelRun = scheduleIdleTask(run, IDLE_TIMEOUT_MS);

    return () => {
      isCancelled = true;
      cancelRun();
      window.removeEventListener("offline", stop);
      stop();
    };
  }, [locale, packKey, start]);

  return (
    <ConfirmDialog
      open={isAsking}
      onOpenChange={(open) => {
        // Closing any way other than "Download" (Not now, Esc, tap outside) is a no.
        if (!open && isAsking) writeConsent(declineLocale(readConsent(), locale));
        setIsAsking(open);
      }}
      title={text.downloads.languagePromptTitle(currentLanguage.nameNative)}
      body={text.downloads.languagePromptBody}
      cancelLabel={text.downloads.notNow}
      confirmLabel={text.downloads.download}
      onConfirm={() => {
        // The reader asked for it: start now, even on a slow connection.
        writeConsent(acceptLocale(readConsent(), locale));
        start();
      }}
    />
  );
}
