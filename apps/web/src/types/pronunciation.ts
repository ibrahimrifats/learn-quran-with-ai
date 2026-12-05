export type WordStatus = "correct" | "wrong" | "skipped";

export type MicrophonePermission = "granted" | "denied" | "prompt";

export interface WordPosition {
  ayahIndex: number;
  wordIndex: number;
}

export interface WordResult extends WordPosition {
  status: WordStatus;
  durationSeconds: number;
  /**
   * When the word was heard, in performance.now() milliseconds, so it can be
   * found again in the learner's recording. Optional: an engine without
   * timings leaves them out and the reader stamps the arrival time instead.
   */
  heardFromMs?: number;
  heardToMs?: number;
}

export type EngineErrorReason =
  | "not_configured"
  | "needs_connection"
  | "unsupported"
  | "storage_full"
  | "microphone_denied"
  | "microphone_unavailable"
  | "failed";

export type EngineState =
  | { status: "idle" }
  | { status: "loading"; progress: number | null }
  | { status: "ready" }
  | { status: "error"; reason: EngineErrorReason };

export interface PronunciationSessionHandlers {
  onWord: (result: WordResult) => void;
  onEnd: () => void;
  onError: (reason: EngineErrorReason) => void;
  /** The check fell well behind the reader (a slow phone), or caught up again. Optional. */
  onCatchUp?: (isBehind: boolean) => void;
}

export interface PronunciationSessionOptions {
  surahNumber: number;
  ayahNumbers: number[];
  ayatWords: string[][];
  startAt: WordPosition;
}

/**
 * The seam between the reader UI and the on-device model
 * (@quran-lab/tajweedformer). The UI only talks to this interface, so engines
 * can be swapped (real model, scripted demo, a future server model) without
 * touching any component.
 */
export interface PronunciationEngine {
  getPermission: () => Promise<MicrophonePermission>;
  requestPermission: () => Promise<MicrophonePermission>;

  /** Downloads and opens the model. Rejects with a PronunciationEngineError. */
  prepare: (onProgress?: (fraction: number) => void) => Promise<void>;

  /**
   * Opens the model at an idle moment if it is already on the device, so the
   * first tap does not wait for it. Never downloads, never fails. Optional.
   */
  prewarm?: () => void;

  /** True when prepare() would finish at once (the model is already open). Optional. */
  isReady?: () => boolean;

  /**
   * True when a model download started on this device and never finished
   * (the page was reloaded or closed mid-download). The reader then calls
   * prepare() by itself, so the download goes on. Optional.
   */
  hasUnfinishedDownload?: () => boolean;

  start: (options: PronunciationSessionOptions, handlers: PronunciationSessionHandlers) => void;

  /** Ends the take gracefully: words still being judged are reported, then onEnd. */
  stop: () => void;

  /** Ends the take and drops anything not yet reported. */
  cancel: () => void;
}
