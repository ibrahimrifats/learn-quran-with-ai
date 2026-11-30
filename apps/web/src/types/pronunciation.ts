export type WordStatus = "correct" | "wrong" | "skipped";

export type MicrophonePermission = "granted" | "denied" | "prompt";

export interface WordResult {
  ayahIndex: number;
  wordIndex: number;
  status: WordStatus;
  durationSeconds: number;
}

export interface PronunciationSessionHandlers {
  onWord: (result: WordResult) => void;
  onEnd: () => void;
}

export interface PronunciationSessionOptions {
  ayatWords: string[][];
  startAt: { ayahIndex: number; wordIndex: number };
}

/**
 * The seam between the reader UI and the on-device model
 * (@quran-lab/tajweedformer). The UI only talks to this interface, so the
 * real engine can replace the mock without touching any component.
 */
export interface PronunciationEngine {
  getPermission: () => Promise<MicrophonePermission>;
  requestPermission: () => Promise<MicrophonePermission>;
  start: (
    options: PronunciationSessionOptions,
    handlers: PronunciationSessionHandlers,
  ) => void;
  stop: () => void;
}
