import type {
  MicrophonePermission,
  PronunciationEngine,
  WordStatus,
} from "@/types/pronunciation";

const WORD_INTERVAL_MS = 650;

const DEMO_WRONG_WORDS = new Set(["4:3", "6:5"]);
const DEMO_SKIPPED_WORDS = new Set(["3:1", "5:1"]);

function demoStatus(ayahIndex: number, wordIndex: number): WordStatus {
  const key = `${ayahIndex}:${wordIndex}`;

  if (DEMO_WRONG_WORDS.has(key)) return "wrong";
  if (DEMO_SKIPPED_WORDS.has(key)) return "skipped";
  return "correct";
}

function demoDuration(word: string) {
  return 0.7 + (word.length % 6) * 0.12;
}

/**
 * UI-only stand-in for the on-device model. It walks through the words on a
 * timer and returns scripted results, so every reader state can be designed
 * and tested without a microphone.
 */
export function createMockPronunciationEngine(): PronunciationEngine {
  let permission: MicrophonePermission = "prompt";
  let timer: ReturnType<typeof setInterval> | null = null;

  const stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };

  return {
    getPermission: async () => permission,

    requestPermission: async () => {
      permission = "granted";
      return permission;
    },

    prepare: async (onProgress) => {
      onProgress?.(1);
    },

    start: ({ ayatWords, startAt }, { onWord, onEnd }) => {
      stop();

      let ayahIndex = startAt.ayahIndex;
      let wordIndex = startAt.wordIndex;

      timer = setInterval(() => {
        const words = ayatWords[ayahIndex];

        if (!words) {
          stop();
          onEnd();
          return;
        }

        const word = words[wordIndex];
        const now = performance.now();

        onWord({
          ayahIndex,
          wordIndex,
          status: demoStatus(ayahIndex, wordIndex),
          durationSeconds: demoDuration(word),
          heardFromMs: now - WORD_INTERVAL_MS,
          heardToMs: now,
        });

        wordIndex += 1;

        if (wordIndex >= words.length) {
          ayahIndex += 1;
          wordIndex = 0;
        }
      }, WORD_INTERVAL_MS);
    },

    stop,
    cancel: stop,
  };
}
