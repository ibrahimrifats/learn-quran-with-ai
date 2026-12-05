/**
 * Settings for the recitation check. The key is a public, origin-locked web
 * key from sdk.quranlab.ai, so it is safe in a NEXT_PUBLIC_ variable: Quran
 * Lab only serves the model to the origins the key lists.
 */
export const pronunciationConfig = {
  quranLabKey: process.env.NEXT_PUBLIC_QURANLAB_KEY ?? "",

  /** "mock" runs the scripted demo engine, for UI work without a key or a mic. */
  engine: process.env.NEXT_PUBLIC_PRONUNCIATION_ENGINE === "mock" ? "mock" : "tajweedformer",

  /** package.json "version", set by next.config.ts. "0" only outside a Next build (tests). */
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION ?? "0",

  judge: {
    /** How many expected sound units ahead of the reader to search. */
    windowUnits: 600,

    /** Unmatched decoded sounds kept before the oldest are dropped as noise. */
    maxPendingTokens: 400,

    /** A word is wrong when more than this share of its sounds were missed or misread. */
    wrongWordErrorRatio: 0.25,

    /** A matched sound below this confidence (0 to 1) counts as unclear. */
    lowConfidence: 0.35,
  },

  /**
   * How the check adapts to the phone it runs on. Lag is the time from the
   * end of a chunk of audio to its verdict; utilisation is lag ÷ chunk length
   * (about the engine's real-time factor, independent of the chunk size).
   */
  adaptation: {
    /** The longer-chunk context for slow phones (Quran Lab docs: 480 ms, "the same left context at the larger chunk", +0.85 MB on first use). */
    slowContext: "c24_l72",

    /** Utilisation above this makes the phone "slow"; it must fall below `leaveSlow` to be "fast" again (hysteresis, so the tier does not flip each take). */
    enterSlow: 0.7,
    leaveSlow: 0.35,

    /** Weight of the newest take in the running average (EWMA). */
    smoothing: 0.3,

    /** One very bad take (a busy phone) counts as at most this utilisation, so it cannot pin the tier. */
    maxTakeUtilisation: 3,

    /** Takes with fewer chunks than this tell us too little to change the tier. */
    minChunks: 10,

    /** "Catching up…" shows above this lag and hides below the second (hysteresis). */
    catchUpShowMs: 1500,
    catchUpHideMs: 800,
  },
} as const;
