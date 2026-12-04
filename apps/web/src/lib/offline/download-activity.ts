import type { PackProgress } from "./run-pack";

export type DownloadKind = "quran" | "tafseer" | "audio";

/** What is downloading right now, per kind; absent when idle. */
export type DownloadActivity = Partial<Record<DownloadKind, PackProgress>>;

const listeners = new Set<() => void>();
let activity: DownloadActivity = {};
const controllers = new Map<DownloadKind, AbortController>();
/** Settles when the running job of each kind has fully ended. */
const finished = new Map<DownloadKind, Promise<unknown>>();

function publish(next: DownloadActivity) {
  activity = next;
  listeners.forEach((listener) => listener());
}

/**
 * Live progress of running downloads, shared by the background Quran pack
 * (mounted in the layout) and Settings (which shows it). Module-level, so a
 * download keeps going and keeps reporting while the reader moves between
 * pages, and only one download of each kind ever runs at a time.
 */
export const downloadActivity = {
  read: () => activity,
  serverSnapshot: {} as DownloadActivity,

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  isRunning: (kind: DownloadKind) => controllers.has(kind),

  /** Runs `job` unless one of this kind is already running. Resolves with its result, or null when skipped. */
  async run<T>(kind: DownloadKind, job: (options: { signal: AbortSignal; onProgress: (progress: PackProgress) => void }) => Promise<T>) {
    if (controllers.has(kind)) return null;

    const controller = new AbortController();
    controllers.set(kind, controller);
    publish({ ...activity, [kind]: { done: 0, failed: 0, total: 0 } });

    // Resolved only after the cleanup below, so replace() never sees a half-ended job.
    let markFinished = () => {};
    finished.set(kind, new Promise<void>((resolve) => (markFinished = resolve)));

    try {
      return await job({
        signal: controller.signal,
        onProgress: (progress) => publish({ ...activity, [kind]: progress }),
      });
    } finally {
      controllers.delete(kind);
      finished.delete(kind);
      const rest = { ...activity };
      delete rest[kind];
      publish(rest);
      markFinished();
    }
  },

  /**
   * Like run, but a job of this kind that is already running is stopped
   * first and awaited, so the new one always starts. For the Quran pack: a
   * new language makes the previous language's pack pointless.
   */
  async replace<T>(kind: DownloadKind, job: (options: { signal: AbortSignal; onProgress: (progress: PackProgress) => void }) => Promise<T>) {
    controllers.get(kind)?.abort();
    await finished.get(kind);
    return downloadActivity.run(kind, job);
  },

  stop(kind: DownloadKind) {
    controllers.get(kind)?.abort();
  },
};
