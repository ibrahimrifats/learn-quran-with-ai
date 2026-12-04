import type { HeardToken } from "./recitation-judge";

/** The CTC head's frame rate: one log-prob row per 40 ms of audio. */
const CTC_FRAME_MS = 40;

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export interface DecodedSoFar {
  /** Heard sounds still kept, oldest first. `tokens[0]` is sound number `offset` of the take. */
  tokens: HeardToken[];
  offset: number;
  /** How many sounds of the take (counted from the take's start) will no longer change. */
  settledCount: number;
}

interface OpenRun {
  id: number;
  startFrame: number;
  endFrame: number;
  confidenceSum: number;
}

/**
 * Greedy CTC decoding that keeps up with a stream, one chunk at a time.
 *
 * The SDK's `chunk.decoded` decodes the whole take again on every chunk, which
 * costs O(take length) per chunk and O(T²) per take. Frames never change once
 * emitted, so this class keeps its state between chunks and only looks at the
 * new frames: O(frames × vocabulary) per chunk, whatever the take's length.
 * It reproduces the SDK's `decodedOf` exactly (see the parity test): the
 * top-1 token per frame, runs merged, blanks dropped, confidence the mean
 * sigmoid of the 20 ms `conf` frames, and every token settled except a run
 * still touching the newest frame.
 */
export class StreamingCtcDecoder {
  private frame = 0;
  private open: OpenRun | null = null;
  private closed: HeardToken[] = [];
  private offset = 0;
  private hasConfidence: boolean | null = null;

  /**
   * @param blankId the CTC blank, which separates repeated sounds
   * @param ignoredIds sounds the judge never sees (the blank, the word bar); still decoded, so runs merge exactly as in the SDK
   */
  constructor(
    private readonly blankId: number,
    private readonly ignoredIds: ReadonlySet<number>,
  ) {}

  /** Frames decoded so far. */
  get frameCount() {
    return this.frame;
  }

  /**
   * One chunk's heads.
   * @param logProbs [frames × vocabulary], row major, 40 ms frames
   * @param conf [2 × frames] logits at 20 ms, or null when the take did not compute it
   */
  push(logProbs: Float32Array, conf: Float32Array | null, frames: number) {
    if (frames === 0) return;

    const vocabulary = logProbs.length / frames;
    this.hasConfidence ??= conf !== null;

    for (let t = 0; t < frames; t += 1) {
      const id = argmax(logProbs, t * vocabulary, vocabulary);
      this.step(id, conf ? sigmoid(conf[2 * t]) : 0, conf ? sigmoid(conf[2 * t + 1]) : 0);
    }
  }

  /** The take ended: the last run can no longer grow. */
  finish() {
    this.closeRun();
  }

  /** Forgets sounds the judge has used up, so memory stays O(pending) however long the take. */
  dropBefore(index: number) {
    const count = Math.min(index - this.offset, this.closed.length);
    if (count <= 0) return;

    this.closed.splice(0, count);
    this.offset += count;
  }

  snapshot(): DecodedSoFar {
    const settledCount = this.offset + this.closed.length;
    const openToken = this.open && !this.ignoredIds.has(this.open.id) ? this.toToken(this.open) : null;

    return {
      tokens: openToken ? [...this.closed, openToken] : this.closed.slice(),
      offset: this.offset,
      settledCount,
    };
  }

  /** One 40 ms frame and its two 20 ms confidences, added one at a time as the SDK does (floating-point order). */
  private step(id: number, firstHalf: number, secondHalf: number) {
    const frame = this.frame;
    this.frame += 1;

    if (id === this.blankId) {
      this.closeRun();
      return;
    }

    if (this.open?.id === id) {
      this.open.endFrame = frame;
      this.open.confidenceSum = this.open.confidenceSum + firstHalf + secondHalf;
      return;
    }

    this.closeRun();
    this.open = { id, startFrame: frame, endFrame: frame, confidenceSum: 0 + firstHalf + secondHalf };
  }

  private closeRun() {
    if (!this.open) return;

    if (!this.ignoredIds.has(this.open.id)) this.closed.push(this.toToken(this.open));
    this.open = null;
  }

  private toToken(run: OpenRun): HeardToken {
    const halfFrames = 2 * (run.endFrame - run.startFrame + 1);

    return {
      id: run.id,
      firstMs: CTC_FRAME_MS * run.startFrame,
      lastMs: CTC_FRAME_MS * run.endFrame,
      confidence: this.hasConfidence ? run.confidenceSum / halfFrames : null,
    };
  }
}

/** The first index of the largest value, as the SDK breaks ties. */
function argmax(values: Float32Array, from: number, count: number) {
  let best = 0;

  for (let i = 1; i < count; i += 1) {
    if (values[from + i] > values[from + best]) best = i;
  }

  return best;
}
