import type { TajweedClient, TajweedModel } from "@quran-lab/tajweedformer";

import { pronunciationConfig } from "@/config/pronunciation";

import { PronunciationEngineError, toPronunciationEngineError } from "./engine-error";

type ProgressListener = (fraction: number) => void;

/**
 * The SDK allows one client per page, and the model is a 55 MB download, so
 * both are module-level singletons shared by every reader on the page. A
 * failed attempt clears its promise, so the next tap retries instead of
 * replaying the old failure.
 */
let clientPromise: Promise<TajweedClient> | null = null;
let modelPromise: Promise<TajweedModel> | null = null;
/** Set once the model is open, so a tap can skip the "preparing" state entirely. */
let isModelOpen = false;

const progressListeners = new Set<ProgressListener>();

/**
 * Set while the model downloads, cleared once it opens. The SDK keeps the
 * bytes it already has, but a reload stops its request and storage() cannot
 * tell a half download from a whole one, so this note is how the next page
 * knows to go on downloading (see hasUnfinishedTajweedDownload).
 */
const DOWNLOAD_PENDING_KEY = "noor-model-download-pending";

/**
 * Set once the model has opened on this device. Creating a TajweedClient
 * registers an install with Quran Lab and runs its bot check, so a page view
 * must not create one just to ask whether a model is stored: without this
 * note, every visitor (crawlers included) became an install that reported
 * storage and Turnstile failures on its "first launch".
 */
const MODEL_ON_DEVICE_KEY = "noor-model-on-device";

function writeNote(key: string, isSet: boolean) {
  try {
    if (isSet) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    // Private mode or storage blocked: the reader just taps the mic again.
  }
}

function readNote(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function setDownloadPending(isPending: boolean) {
  writeNote(DOWNLOAD_PENDING_KEY, isPending);
}

/** A download started on this device and never finished (the page was reloaded or closed). */
export function hasUnfinishedTajweedDownload() {
  if (!pronunciationConfig.quranLabKey || isModelOpen) return false;
  return readNote(DOWNLOAD_PENDING_KEY);
}

function notifyProgress(bytesDone: number, bytesTotal: number) {
  const fraction = bytesTotal > 0 ? Math.min(1, bytesDone / bytesTotal) : 0;
  progressListeners.forEach((listener) => listener(fraction));
}

function getClient() {
  clientPromise ??= (async () => {
    if (!pronunciationConfig.quranLabKey) throw new PronunciationEngineError("not_configured");

    // Imported on demand: the SDK injects Quran Lab's loader into the page,
    // which must never run during server rendering.
    const { TajweedClient } = await import("@quran-lab/tajweedformer");

    return TajweedClient.create({
      key: pronunciationConfig.quranLabKey,
      appVersion: pronunciationConfig.appVersion,
      // The multi-threaded engine where the page is cross-origin isolated (the
      // COOP/COEP headers in next.config.ts) and the phone has 4+ cores: most
      // cheap Androids have 8 slow ones. Elsewhere (Safari) it stays on one.
      threads: "auto",
    });
  })().catch((error: unknown) => {
    clientPromise = null;
    throw error;
  });

  return clientPromise;
}

async function isModelStored(client: TajweedClient) {
  try {
    const { models } = await client.storage();
    return models.some((model) => model.bytes > 0);
  } catch {
    return false;
  }
}

async function openModel() {
  const client = await getClient();

  // Already on the device: open it straight away. An app release never
  // touches it (it lives on Quran Lab's origin), and the SDK fetches a new
  // model version by itself in the background while online, so waiting on
  // prefetch() here would only add a network round trip to every first tap.
  // A half download also has bytes on the device, so the pending note wins:
  // prefetch() then fetches only what is missing (it resumes from the last byte).
  if (hasUnfinishedTajweedDownload() || !(await isModelStored(client))) {
    setDownloadPending(true);
    // Progress 0 tells the UI this is the one-time download, not a quick open.
    notifyProgress(0, 1);
    try {
      await client.prefetch({ onProgress: ({ bytesDone, bytesTotal }) => notifyProgress(bytesDone, bytesTotal) });
    } catch {
      // model() below downloads again or reports the real problem.
    }
  } else if (navigator.onLine) {
    // storage() counts a half-finished download too (an earlier attempt that
    // failed, or a phone that cleared our pending note). model() would then
    // download the rest with no progress, and the mic would look dead for a
    // minute. prefetch() returns at once when the model is complete, so the
    // bar appears only when bytes are really missing.
    try {
      await client.prefetch({
        onProgress: ({ bytesDone, bytesTotal }) => {
          if (bytesDone >= bytesTotal) return;
          setDownloadPending(true);
          notifyProgress(bytesDone, bytesTotal);
        },
      });
    } catch {
      // model() below downloads again or reports the real problem.
    }
  }

  const model = await client.model();
  isModelOpen = true;
  setDownloadPending(false);
  writeNote(MODEL_ON_DEVICE_KEY, true);
  return model;
}

/** True when the model is open in this page: starting a take costs nothing. */
export function isTajweedModelOpen() {
  return isModelOpen;
}

/**
 * Learners see one friendly sentence; developers need the SDK's exact reason
 * (for example "origin_not_allowed" or "local_needs_development_key").
 */
function warnInDevelopment(error: unknown) {
  if (process.env.NODE_ENV !== "development") return;

  if (!pronunciationConfig.quranLabKey) {
    console.warn(
      "[pronunciation] NEXT_PUBLIC_QURANLAB_KEY is empty. Add a development web key from " +
        "https://sdk.quranlab.ai/keys to apps/web/.env.local, then restart `pnpm dev`.",
    );
    return;
  }

  const { code, message, fix } = (error ?? {}) as { code?: string; message?: string; fix?: string };
  console.warn(`[pronunciation] Quran Lab SDK error: ${code ?? "unknown"}: ${message ?? ""}`, fix ?? "", error);
}

/** Bytes the model takes on this device (0 when not downloaded), or null without a Quran Lab key. */
export async function tajweedModelBytes(): Promise<number | null> {
  if (!pronunciationConfig.quranLabKey) return null;
  // Never opened or downloading here, so nothing is stored. Asking would create
  // a client (an install, Quran Lab's script, frame and worker) for a page view.
  if (!isModelOpen && !readNote(MODEL_ON_DEVICE_KEY) && !readNote(DOWNLOAD_PENDING_KEY)) return 0;

  const { models } = await (await getClient()).storage();
  return models.reduce((total, model) => total + model.bytes, 0);
}

/** Frees the model's space. The next "Read with AI" downloads it again. */
export async function removeTajweedModel() {
  await (await getClient()).removeModels();
  modelPromise = null;
  isModelOpen = false;
  setDownloadPending(false);
  writeNote(MODEL_ON_DEVICE_KEY, false);
}

/**
 * Opens the model when the browser is idle, but only if it is already on the
 * device: decrypting and warming it (about 0.7 s on an entry-level Android,
 * per Quran Lab) then happens before the tap, not after. Never downloads, and
 * a failure is left for the tap to report.
 */
export function prewarmTajweedModel() {
  // A half download is resumed by the reader with progress shown, not here.
  if (!pronunciationConfig.quranLabKey || modelPromise || hasUnfinishedTajweedDownload()) return;
  // Never opened here: nothing to warm, and no client (no install) for a mere visit.
  if (!readNote(MODEL_ON_DEVICE_KEY)) return;

  const open = () => {
    tajweedModelBytes()
      .then((bytes) => {
        if (bytes) return loadTajweedModel();
        // The browser evicted the model: stop warming until the next real tap.
        writeNote(MODEL_ON_DEVICE_KEY, false);
      })
      .catch(() => {});
  };

  if (typeof requestIdleCallback === "function") requestIdleCallback(open, { timeout: 5000 });
  else setTimeout(open, 1500);
}

export async function loadTajweedModel(onProgress?: ProgressListener) {
  if (onProgress) progressListeners.add(onProgress);

  modelPromise ??= openModel().catch((error: unknown) => {
    modelPromise = null;
    warnInDevelopment(error);
    const engineError = toPronunciationEngineError(error);
    // Only a lost connection is worth resuming on the next page by itself; a
    // full disk or an unsupported browser would just fail again on every visit.
    if (engineError.reason !== "needs_connection") setDownloadPending(false);
    throw engineError;
  });

  try {
    return await modelPromise;
  } finally {
    if (onProgress) progressListeners.delete(onProgress);
  }
}
