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

const progressListeners = new Set<ProgressListener>();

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

async function openModel() {
  const client = await getClient();

  try {
    await client.prefetch({ onProgress: ({ bytesDone, bytesTotal }) => notifyProgress(bytesDone, bytesTotal) });
  } catch {
    // The download can fail offline even though a copy is already on the
    // device; model() opens that copy, or reports the real problem.
  }

  return client.model();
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

  const { models } = await (await getClient()).storage();
  return models.reduce((total, model) => total + model.bytes, 0);
}

/** Frees the model's space. The next "Read with AI" downloads it again. */
export async function removeTajweedModel() {
  await (await getClient()).removeModels();
  modelPromise = null;
}

/**
 * Opens the model when the browser is idle, but only if it is already on the
 * device: decrypting and warming it (about 0.7 s on an entry-level Android,
 * per Quran Lab) then happens before the tap, not after. Never downloads, and
 * a failure is left for the tap to report.
 */
export function prewarmTajweedModel() {
  if (!pronunciationConfig.quranLabKey || modelPromise) return;

  const open = () => {
    tajweedModelBytes()
      .then((bytes) => (bytes ? loadTajweedModel() : undefined))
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
    throw toPronunciationEngineError(error);
  });

  try {
    return await modelPromise;
  } finally {
    if (onProgress) progressListeners.delete(onProgress);
  }
}
