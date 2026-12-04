import type { TajweedDecoded, TajweedModel, TajweedSession } from "@quran-lab/tajweedformer";

import { pronunciationConfig } from "@/config/pronunciation";
import type {
  PronunciationEngine,
  PronunciationSessionHandlers,
  PronunciationSessionOptions,
  WordResult,
} from "@/types/pronunciation";

import { PronunciationEngineError, isCancellation, toPronunciationEngineError } from "./engine-error";
import { assembleExpectedRecitation } from "./expected-recitation";
import { queryMicrophonePermission, requestMicrophonePermission } from "./microphone-permission";
import { RecitationJudge, type HeardUpdate } from "./recitation-judge";
import { loadTajweedModel } from "./tajweedformer-model";

type TakeState = "running" | "stopping" | "cancelled";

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

  const run = async () => {
    const model = await loadTajweedModel();
    const judge = new RecitationJudge(await loadExpectedRecitation(model, options), pronunciationConfig.judge);

    if (stateIs("cancelled")) return;
    if (stateIs("stopping")) return handlers.onEnd();

    session = await model.listen();
    clockZero = performance.now();

    if (stateIs("cancelled")) {
      await session.cancel().catch(() => {});
      return;
    }

    if (stateIs("stopping")) requestFinish();

    let sawFinalChunk = false;

    for await (const chunk of session.chunks) {
      if (stateIs("cancelled")) break;

      sawFinalChunk = chunk.decoded.isFinal;
      report(judge.update(toHeardUpdate(chunk.decoded, model)));

      if (judge.isComplete && stateIs("running")) {
        state = "stopping";
        requestFinish();
      }
    }

    if (stateIs("cancelled")) return;

    if (!sawFinalChunk) await judgeRemainingAudio(judge, model);

    reportRecitedAyat(session, options, judged);
    handlers.onEnd();
  };

  // A take that ended on its own (time limit, tab hidden) is already closed;
  // its last chunks were judged in the loop, so a failure here loses nothing.
  const judgeRemainingAudio = async (judge: RecitationJudge, model: TajweedModel) => {
    try {
      requestFinish();
      const heads = await finishing;
      if (heads) report(judge.update({ ...toHeardUpdate(heads.decoded(), model), isFinal: true }));
    } catch {}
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
