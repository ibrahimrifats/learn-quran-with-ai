import { describe, expect, it } from "vitest";

import { StreamingCtcDecoder } from "./streaming-ctc-decoder";

const VOCABULARY = 38;
const BLANK = 0;
const WORD_BAR = 1;
const IGNORED = new Set([BLANK, WORD_BAR]);

interface SdkToken {
  id: number;
  firstMs: number;
  lastMs: number;
  confidence: number | null;
}

type DecodedOf = (input: {
  logProbs: Float32Array;
  conf: Float32Array | null;
  n40: number;
  isFinal: boolean;
}) => { tokens: SdkToken[]; settled: number };

/**
 * The SDK's own decoder, imported by path because the package does not export
 * it. If an SDK upgrade changes how it decodes, these tests fail and the
 * streaming decoder must follow.
 */
async function loadSdkDecodedOf(): Promise<DecodedOf> {
  const url = new URL("../../../node_modules/@quran-lab/tajweedformer/web/api/heads.js", import.meta.url);
  const sdkHeads = (await import(/* @vite-ignore */ url.href)) as { decodedOf: DecodedOf };
  return sdkHeads.decodedOf;
}

/** Deterministic random numbers, so a failure can be replayed. */
function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frames that look like speech: runs of the same sound, blanks and word bars between them, some ties. */
function fakeHeads(random: () => number, frames: number) {
  const logProbs = new Float32Array(frames * VOCABULARY);
  const conf = new Float32Array(frames * 2);
  let current = 2;

  for (let t = 0; t < frames; t += 1) {
    const roll = random();
    if (roll < 0.25) current = BLANK;
    else if (roll < 0.3) current = WORD_BAR;
    else if (roll < 0.55) current = 2 + Math.floor(random() * (VOCABULARY - 2));

    for (let i = 0; i < VOCABULARY; i += 1) logProbs[t * VOCABULARY + i] = -5 - random() * 5;
    logProbs[t * VOCABULARY + current] = -0.1;
    // An exact tie now and then: the lowest id must win, as in the SDK.
    if (random() < 0.05) logProbs[t * VOCABULARY + 37] = -0.1;

    conf[2 * t] = random() * 8 - 4;
    conf[2 * t + 1] = random() * 8 - 4;
  }

  return { logProbs, conf };
}

function randomChunkSizes(random: () => number, frames: number) {
  const sizes: number[] = [];
  let left = frames;

  while (left > 0) {
    const size = Math.min(left, Math.floor(random() * 13));
    sizes.push(size);
    left -= size;
  }

  return sizes;
}

/** What the judge received before this change, from the SDK's decoded layer. */
function judgeView(decoded: { tokens: SdkToken[]; settled: number }) {
  const tokens: SdkToken[] = [];
  let settledCount = 0;

  decoded.tokens.forEach((token, index) => {
    if (IGNORED.has(token.id)) return;
    tokens.push({ id: token.id, firstMs: token.firstMs, lastMs: token.lastMs, confidence: token.confidence });
    if (index < decoded.settled) settledCount += 1;
  });

  return { tokens, settledCount };
}

describe("StreamingCtcDecoder", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])("matches the SDK's decodedOf after every chunk (seed %i)", async (seed) => {
    const decodedOf = await loadSdkDecodedOf();
    const random = mulberry32(seed);
    const frames = 300;
    const { logProbs, conf } = fakeHeads(random, frames);
    const decoder = new StreamingCtcDecoder(BLANK, IGNORED);

    let done = 0;
    for (const size of randomChunkSizes(random, frames)) {
      decoder.push(
        logProbs.subarray(done * VOCABULARY, (done + size) * VOCABULARY),
        conf.subarray(done * 2, (done + size) * 2),
        size,
      );
      done += size;

      const expected = judgeView(
        decodedOf({ logProbs: logProbs.subarray(0, done * VOCABULARY), conf: conf.subarray(0, done * 2), n40: done, isFinal: false }),
      );
      const actual = decoder.snapshot();

      expect(actual.tokens).toEqual(expected.tokens);
      expect(actual.settledCount).toBe(expected.settledCount);
    }

    decoder.finish();
    const final = judgeView(decodedOf({ logProbs, conf, n40: frames, isFinal: true }));
    expect(decoder.snapshot().tokens).toEqual(final.tokens);
    expect(decoder.snapshot().settledCount).toBe(final.tokens.length);
  });

  it("gives null confidence when the take has no conf head, like the SDK", async () => {
    const decodedOf = await loadSdkDecodedOf();
    const { logProbs } = fakeHeads(mulberry32(42), 50);
    const decoder = new StreamingCtcDecoder(BLANK, IGNORED);

    decoder.push(logProbs, null, 50);

    const expected = judgeView(decodedOf({ logProbs, conf: null, n40: 50, isFinal: false }));
    expect(decoder.snapshot().tokens).toEqual(expected.tokens);
  });

  it("forgets used-up sounds but keeps counting from the take's start", () => {
    const { logProbs, conf } = fakeHeads(mulberry32(7), 200);
    const decoder = new StreamingCtcDecoder(BLANK, IGNORED);
    decoder.push(logProbs, conf, 200);

    const before = decoder.snapshot();
    decoder.dropBefore(5);
    const after = decoder.snapshot();

    expect(after.offset).toBe(5);
    expect(after.settledCount).toBe(before.settledCount);
    expect(after.tokens).toEqual(before.tokens.slice(5));
  });

  it("never drops a sound that is not settled yet", () => {
    const decoder = new StreamingCtcDecoder(BLANK, IGNORED);
    const logProbs = new Float32Array(VOCABULARY).fill(-9);
    logProbs[5] = 0;

    decoder.push(logProbs, null, 1);
    decoder.dropBefore(10);

    expect(decoder.snapshot()).toMatchObject({ offset: 0, settledCount: 0, tokens: [{ id: 5 }] });
  });
});
