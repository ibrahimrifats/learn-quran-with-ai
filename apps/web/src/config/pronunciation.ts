/**
 * Settings for the recitation check. The key is a public, origin-locked web
 * key from sdk.quranlab.ai, so it is safe in a NEXT_PUBLIC_ variable: Quran
 * Lab only serves the model to the origins the key lists.
 */
export const pronunciationConfig = {
  quranLabKey: process.env.NEXT_PUBLIC_QURANLAB_KEY ?? "",

  /** "mock" runs the scripted demo engine, for UI work without a key or a mic. */
  engine: process.env.NEXT_PUBLIC_PRONUNCIATION_ENGINE === "mock" ? "mock" : "tajweedformer",

  appVersion: process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0",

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
} as const;
