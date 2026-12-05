import type {
  TajweedChunk,
  TajweedDecoded,
  TajweedHeads,
  TajweedModel,
  TajweedSession,
} from "@quran-lab/tajweedformer";

import { pronunciationConfig } from "@/config/pronunciation";
import type {
  PronunciationEngine,
  PronunciationSessionHandlers,
  PronunciationSessionOptions,
  WordResult,
} from "@/types/pronunciation";

import { chooseContext, readDeviceProfile } from "./device-profile";
import { PronunciationEngineError, isCancellation, toPronunciationEngineError } from "./engine-error";
import { assembleExpectedRecitation } from "./expected-recitation";
import { queryMicrophonePermission, requestMicrophonePermission } from "./microphone-permission";
import { RecitationJudge, type HeardUpdate } from "./recitation-judge";
import { StreamingCtcDecoder } from "./streaming-ctc-decoder";
import { TakeMetrics } from "./take-metrics";
import {
  hasUnfinishedTajweedDownload,
  isTajweedModelOpen,
  loadTajweedModel,
  prewarmTajweedModel,
} from "./tajweedformer-model";

type TakeState = "running" | "stopping" | "cancelled";

/** The sounds (CTC) and how sure the model is of them: all the judge reads. */
const JUDGED_HEADS = ["log_probs", "conf"] as const;

interface RecitationTake {
  stop: () => void;
  cancel: () => void;
}

/**
 * The real engine: @quran-lab/tajweedformer runs the model on the learner's
 * device (inside Quran Lab's sandboxed frame), and RecitationJudge turns what
 * it hears into a verdict per word while the learner is still reading.
 */
export function createTajweedFormerEngine(): PronunciationEngine {
  let activeTake: RecitationTake | null = null;

  return {
    getPermission: queryMicrophonePermission,
    requestPermission: requestMicrophonePermission,

    prepare: async (onProgress) => {
      await loadTajweedModel(onProgress);
    },

    prewarm: prewarmTajweedModel,
    isReady: isTajweedModelOpen,
    hasUnfinishedDownload: hasUnfinishedTajweedDownload,

    start: (options, handlers) => {
      activeTake?.cancel();
      activeTake = startRecitationTake(options, handlers);
    },

    stop: () => activeTake?.stop(),

    cancel: () => {
      activeTake?.cancel();
      activeTake = null;
    },
  };
}

function startRecitationTake(
  options: PronunciationSessionOptions,
  handlers: PronunciationSessionHandlers,
): RecitationTake {
  let state: TakeState = "running";

  // Read through a function: stop() and cancel() change `state` while run()
  // is awaiting, which TypeScript's narrowing cannot see.
  const stateIs = (expected: TakeState) => state === expected;
  let session: TajweedSession | null = null;
  /** performance.now() when listening began: the zero of the model's token times. */
  let clockZero = 0;
  let finishing: ReturnType<TajweedSession["finish"]> | null = null;

  const judged: WordResult[] = [];

  const requestFinish = () => {
    if (session) finishing ??= session.finish();
  };

  const report = (results: WordResult[]) => {
    if (state === "cancelled") return;

    judged.push(...results);
    results.forEach((result) => handlers.onWord(onPageClock(result, clockZero)));
  };

  const setCatchUp = (isBehind: boolean | null) => {
    if (isBehind !== null && state !== "cancelled") handlers.onCatchUp?.(isBehind);
  };

  const run = async () => {
    const model = await loadTajweedModel();
    const judge = new RecitationJudge(await loadExpectedRecitation(model, options), pronunciationConfig.judge);

    if (stateIs("cancelled")) return;
    if (stateIs("stopping")) return handlers.onEnd();

    const context = chooseContext(readDeviceProfile(), model, navigator.onLine);
    const metrics = new TakeMetrics(context, model.chunkMs(context));
    const decoder = new StreamingCtcDecoder(model.tokens.blank, ignoredTokenIds(model));
    /** Set if a chunk was ever missed: the decoder can't fill a gap, so the take falls back to the SDK's full decode. */
    let missedChunk = false;

    // Only the heads the judge reads: the engine computes nothing else.
    session = await model.listen({ heads: [...JUDGED_HEADS], context });
    clockZero = performance.now();

    if (stateIs("cancelled")) {
      await session.cancel().catch(() => {});
      return;
    }

    if (stateIs("stopping")) requestFinish();

    for await (const chunk of session.chunks) {
      if (stateIs("cancelled")) break;

      missedChunk ||= chunk.firstFrame !== decoder.frameCount;
      const heard = missedChunk ? toHeardUpdate(chunk.decoded, model) : decodeChunk(decoder, chunk);

      report(judge.update(heard));
      decoder.dropBefore(judge.consumedTokenCount);

      if (chunk.endMs > chunk.startMs) {
        setCatchUp(metrics.record(performance.now() - (clockZero + chunk.endMs), stateIs("running")));
      }

      if (judge.isComplete && stateIs("running")) {
        state = "stopping";
        requestFinish();
      }
    }

    if (stateIs("cancelled")) return;

    await judgeRemainingAudio(judge, model, decoder, missedChunk);
    if (metrics.isBehind) setCatchUp(false);
    metrics.save();

    reportRecitedAyat(session, options, judged);
    handlers.onEnd();
  };

  /**
   * The take is over: every sound can now be judged. The decoder already has
   * every frame unless a chunk was missed; then the take's full heads (from
   * finish(), O(T) once) are decoded instead. A take that ended on its own is
   * already closed, so finish() just returns its heads; if it fails, what the
   * decoder holds is still judged.
   */
  const judgeRemainingAudio = async (
    judge: RecitationJudge,
    model: TajweedModel,
    decoder: StreamingCtcDecoder,
    missedChunk: boolean,
  ) => {
    let heads: TajweedHeads | null = null;
    try {
      requestFinish();
      heads = (await finishing) ?? null;
    } catch {}

    const allFrames = heads?.get("log_probs")?.frames ?? decoder.frameCount;

    if (heads && (missedChunk || allFrames !== decoder.frameCount)) {
      report(judge.update({ ...toHeardUpdate(heads.decoded(), model), isFinal: true }));
      return;
    }

    // Without the take's heads a decoder with a gap can't be trusted: what was judged stands.
    if (missedChunk) return;

    decoder.finish();
    report(judge.update({ ...decoder.snapshot(), isFinal: true }));
  };

  run().catch((error: unknown) => {
    if (state === "cancelled" || isCancellation(error)) return;

    state = "cancelled";
    session?.cancel().catch(() => {});
    handlers.onError(toPronunciationEngineError(error).reason);
  });

  return {
    stop: () => {
      if (state !== "running") return;

      state = "stopping";
      requestFinish();
    },

    cancel: () => {
      state = "cancelled";
      session?.cancel().catch(() => {});
    },
  };
}

/** Token times count from the start of listening; the reader's recorder uses performance.now(). */
function onPageClock(result: WordResult, clockZero: number): WordResult {
  if (result.heardFromMs === undefined || result.heardToMs === undefined) return result;

  return { ...result, heardFromMs: clockZero + result.heardFromMs, heardToMs: clockZero + result.heardToMs };
}

async function loadExpectedRecitation(model: TajweedModel, options: PronunciationSessionOptions) {
  const reference = model.reference;
  if (!reference) throw new PronunciationEngineError("unsupported");

  const ayahNumbers = options.ayahNumbers.slice(options.startAt.ayahIndex);
  const tables = await Promise.all(
    ayahNumbers.map((ayahNumber) => reference.units(options.surahNumber, ayahNumber)),
  );

  return assembleExpectedRecitation(tables, options, ignoredTokenIds(model));
}

function ignoredTokenIds(model: TajweedModel) {
  return new Set([model.tokens.blank, model.tokens.wordBar]);
}

/** O(new frames): only this chunk's heads, never the whole take's decoded layer. */
function decodeChunk(decoder: StreamingCtcDecoder, chunk: TajweedChunk): HeardUpdate {
  const logProbs = chunk.heads.get("log_probs");
  if (logProbs) decoder.push(logProbs.values, chunk.heads.get("conf")?.values ?? null, logProbs.frames);

  return { ...decoder.snapshot(), isFinal: false };
}

function toHeardUpdate(decoded: TajweedDecoded, model: TajweedModel): HeardUpdate {
  const ignored = ignoredTokenIds(model);
  const tokens: HeardUpdate["tokens"] = [];
  let settledCount = 0;

  decoded.tokens.forEach((token, index) => {
    if (ignored.has(token.id)) return;

    tokens.push({
      id: token.id,
      firstMs: token.firstMs,
      lastMs: token.lastMs,
      confidence: token.confidence,
    });

    if (index < decoded.settled) settledCount += 1;
  });

  return { tokens, settledCount, isFinal: decoded.isFinal };
}

/**
 * Tells Quran Lab's anonymous statistics which ayat were read and how our
 * judge scored them. Optional for the SDK, so a failure is ignored.
 */
function reportRecitedAyat(
  session: TajweedSession | null,
  options: PronunciationSessionOptions,
  judged: WordResult[],
) {
  if (!session || judged.length === 0) return;

  const mistakesByAyah = new Map<number, number>();

  for (const result of judged) {
    const ayahNumber = options.ayahNumbers[result.ayahIndex];
    const mistakes = result.status === "correct" ? 0 : 1;

    mistakesByAyah.set(ayahNumber, (mistakesByAyah.get(ayahNumber) ?? 0) + mistakes);
  }

  const ayahNumbers = [...mistakesByAyah.keys()];
  const perAyah = Object.fromEntries(
    [...mistakesByAyah].map(([ayahNumber, mistakes]) => [
      ayahNumber,
      mistakes === 0 ? { correct: true as const } : { correct: false as const, mistakes },
    ]),
  );

  try {
    session.reportRecited(options.surahNumber, Math.min(...ayahNumbers), Math.max(...ayahNumbers), {
      perAyah,
    });
  } catch {}
}
