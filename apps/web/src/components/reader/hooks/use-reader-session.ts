"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { saveLastRead } from "@/hooks/use-on-device-reading";
import { recordRecitationCheck } from "@/lib/feedback/engagement";
import { toPronunciationEngineError } from "@/lib/pronunciation/engine-error";
import type { PermissionDialog, ReaderMode, ReaderView } from "@/lib/reader/reader-types";
import { readStartAyahInView } from "@/lib/reader/visible-ayah";
import {
  computeSessionStats,
  globalWordIndex,
  nextAyahIndexAfter,
  rewindToAyah,
  statusLinesByAyah,
  wordsBeforeAyah,
} from "@/lib/reader/session-stats";
import type { EngineErrorReason, EngineState, PronunciationEngine, WordResult } from "@/types/pronunciation";

/** Engines without timings: use the arrival time, so the recording can still be cut per ayah. */
function withHeardTime(result: WordResult): WordResult {
  if (result.heardToMs !== undefined) return result;

  const now = performance.now();
  return { ...result, heardFromMs: now - result.durationSeconds * 1000, heardToMs: now };
}

/** A continued take may resume far from where the reader scrolled: bring its next ayah back on screen. */
function scrollAyahIntoView(ayahNumber: number | undefined) {
  if (ayahNumber === undefined) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(`ayah-${ayahNumber}`)?.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
}

interface UseReaderSessionOptions {
  surahNumber: number;
  ayahNumbers: number[];
  ayatWords: string[][];
  engine: PronunciationEngine;
  initialMode: ReaderMode;
  onListeningStart?: () => void;
}

export function useReaderSession({
  surahNumber,
  ayahNumbers,
  ayatWords,
  engine,
  initialMode,
  onListeningStart,
}: UseReaderSessionOptions) {
  const [mode, setModeState] = useState<ReaderMode>(initialMode);
  const [view, setView] = useState<ReaderView>("list");
  const [isListening, setIsListening] = useState(false);
  /** The check is well behind the reader (a slow phone); the dock says so instead of looking frozen. */
  const [isCatchingUp, setIsCatchingUp] = useState(false);
  const [results, setResults] = useState<WordResult[]>([]);
  /** Global position of the take's first word: 0 from the top, larger when started mid-surah. */
  const [startOffset, setStartOffset] = useState(0);
  const [isPeekingAll, setIsPeekingAll] = useState(false);
  const [peekedAyat, setPeekedAyat] = useState<ReadonlySet<number>>(new Set());
  const [permissionDialog, setPermissionDialog] = useState<PermissionDialog>(null);
  const [engineState, setEngineState] = useState<EngineState>({ status: "idle" });

  /**
   * Bumped by every start and reset. Engine callbacks carry the number of the
   * take they belong to, so words from a take the learner already threw away
   * can never land in the new one.
   */
  const takeRef = useRef(0);
  const preparingRef = useRef<Promise<boolean> | null>(null);
  /** "Read again" waiting on the mic permission dialog: that take begins at the rewound ayah, not at the ayah in view. */
  const isRetryPendingRef = useRef(false);
  /**
   * The take's position, read by retryAyah through a ref so that callback
   * stays the same while words arrive: every memoised ayah row receives it,
   * and a new function per word would re-render the whole surah.
   */
  const positionRef = useRef({ startOffset, resultCount: results.length });
  useEffect(() => {
    positionRef.current = { startOffset, resultCount: results.length };
  }, [startOffset, results.length]);

  const stats = useMemo(() => computeSessionStats(ayatWords, results, startOffset), [ayatWords, results, startOffset]);
  const statusLines = useMemo(() => statusLinesByAyah(results), [results]);

  const currentWord = isListening ? globalWordIndex(ayatWords, startOffset + results.length) : null;
  /** The ayah of the last word heard: what "Repeat this ayah" reads again. */
  const currentAyahIndex =
    results.length > 0 ? (globalWordIndex(ayatWords, startOffset + results.length - 1)?.ayahIndex ?? null) : null;

  useEffect(() => () => engine.cancel(), [engine]);

  const handleEngineError = useCallback((reason: EngineErrorReason) => {
    setIsListening(false);
    setIsCatchingUp(false);

    if (reason === "microphone_denied") {
      setPermissionDialog("denied");
      return;
    }

    setEngineState({ status: "error", reason });
  }, []);

  const prepareEngine = useCallback(() => {
    // Model already open (an earlier page or the prewarm): no "preparing" flash.
    if (engine.isReady?.()) {
      setEngineState((current) => (current.status === "ready" ? current : { status: "ready" }));
      return Promise.resolve(true);
    }

    preparingRef.current ??= engine
      .prepare((progress) => setEngineState({ status: "loading", progress }))
      .then(() => {
        setEngineState({ status: "ready" });
        return true;
      })
      .catch((error: unknown) => {
        handleEngineError(toPronunciationEngineError(error).reason);
        return false;
      })
      .finally(() => {
        preparingRef.current = null;
      });

    setEngineState((current) => (current.status === "ready" ? current : { status: "loading", progress: null }));

    return preparingRef.current;
  }, [engine, handleEngineError]);

  // Opens the model before the mic tap, but only once the reader shows they
  // want a mic mode: being in one, or hovering, focusing or pressing its tab.
  // Warming it on every visit loaded Quran Lab's script, frame and worker for
  // plain readers too, just as they started tapping (slow INP, Dec 2026).
  // prewarm() only opens a model already on the device; it never downloads.
  const prewarmRequestedRef = useRef(false);
  const prewarmEngine = useCallback(
    (forMode: ReaderMode) => {
      if (forMode === "read" || prewarmRequestedRef.current) return;
      prewarmRequestedRef.current = true;
      engine.prewarm?.();
    },
    [engine],
  );

  // A download cut short by a reload or a closed tab goes on by itself, with
  // the same progress bar, from where it stopped: the reader asked for it.
  useEffect(() => {
    if (!navigator.onLine || !engine.hasUnfinishedDownload?.()) return;
    // After the first paint, so the page shows before the download resumes.
    const timer = window.setTimeout(() => void prepareEngine(), 0);
    return () => window.clearTimeout(timer);
  }, [engine, prepareEngine]);

  useEffect(() => {
    prewarmEngine(mode);
  }, [mode, prewarmEngine]);

  const stopListening = useCallback(() => {
    engine.stop();
    setIsListening(false);
  }, [engine]);

  /**
   * `rewound` comes from "Read again", which calls this in the same tap that
   * cut the results back, before React has re-rendered: it carries the new
   * position so the take doesn't read the old one from this closure.
   */
  const startListening = useCallback(async (rewound?: { startOffset: number; resultCount: number }) => {
    // Also reached from the permission dialog, not only the mic button.
    if (!rewound && stats.isFinished) return;
    const take = ++takeRef.current;

    const isReady = await prepareEngine();
    if (!isReady || take !== takeRef.current) return;

    // Where to begin. The statistics belong to the reader until they tap Start
    // over (reset), so a take with results always continues where it stopped
    // and adds to them, and "Read again" continues from the ayah it rewound
    // to. Only a fresh session starts at the ayah in view, so a reader who
    // scrolled to ayah 70 is not judged against ayah 1.
    const offset = rewound?.startOffset ?? startOffset;
    const heardCount = rewound?.resultCount ?? results.length;
    const isRetry = rewound !== undefined || isRetryPendingRef.current;
    isRetryPendingRef.current = false;
    const isContinuing = heardCount > 0 || isRetry;
    const startPosition = isContinuing
      ? offset + heardCount
      : wordsBeforeAyah(ayatWords, readStartAyahInView(null) ?? 0);
    const startAt = globalWordIndex(ayatWords, startPosition) ?? { ayahIndex: 0, wordIndex: 0 };

    if (isContinuing) scrollAyahIntoView(ayahNumbers[startAt.ayahIndex]);
    else setStartOffset(startPosition);

    onListeningStart?.();
    setIsListening(true);

    const isCurrentTake = () => take === takeRef.current;
    let wordsInTake = 0;
    const takeStartOffset = isContinuing ? offset : startPosition;
    const resultsBeforeTake = isContinuing ? heardCount : 0;

    engine.start(
      { surahNumber, ayahNumbers, ayatWords, startAt },
      {
        onWord: (result) => {
          if (!isCurrentTake()) return;
          wordsInTake += 1;
          setResults((previous) => [...previous, withHeardTime(result)]);
        },
        onCatchUp: (isBehind) => {
          if (isCurrentTake()) setIsCatchingUp(isBehind);
        },
        onEnd: () => {
          if (!isCurrentTake()) return;
          setIsListening(false);
          setIsCatchingUp(false);
          if (wordsInTake === 0) return;
          // Counts toward the (local-only) feedback prompt: a real check, not an empty take.
          recordRecitationCheck();
          // Remembered on this device, so "Continue reading" and Read with AI
          // open at this ayah next time (read 1-10 today, start at 11 tomorrow).
          const resumeIndex = nextAyahIndexAfter(ayatWords, takeStartOffset, resultsBeforeTake + wordsInTake);
          const resumeAyah = resumeIndex === null ? undefined : ayahNumbers[resumeIndex];
          if (resumeAyah !== undefined) saveLastRead(surahNumber, resumeAyah);
        },
        onError: (reason) => {
          if (isCurrentTake()) handleEngineError(reason);
        },
      },
    );
  }, [
    ayahNumbers,
    ayatWords,
    engine,
    handleEngineError,
    onListeningStart,
    prepareEngine,
    results.length,
    startOffset,
    stats.isFinished,
    surahNumber,
  ]);

  const toggleMicrophone = useCallback(async () => {
    if (isListening) {
      stopListening();
      return;
    }

    // Nothing left to read: the statistics stay until Start over (the dock says so).
    if (engineState.status === "loading" || stats.isFinished) return;

    const permission = await engine.getPermission();

    if (permission === "granted") void startListening();
    else setPermissionDialog(permission === "denied" ? "denied" : "ask");
  }, [engine, engineState.status, isListening, startListening, stats.isFinished, stopListening]);

  const allowMicrophone = useCallback(async () => {
    const permission = await engine.requestPermission();

    if (permission === "granted") {
      setPermissionDialog(null);
      void startListening();
      return;
    }

    setPermissionDialog("denied");
  }, [engine, startListening]);

  const reset = useCallback(() => {
    takeRef.current += 1;
    isRetryPendingRef.current = false;
    engine.cancel();

    setIsListening(false);
    setIsCatchingUp(false);
    setResults([]);
    setStartOffset(0);
    setIsPeekingAll(false);
    setPeekedAyat(new Set());
  }, [engine]);

  /**
   * "Read again": throws away what was heard from the start of `ayahIndex`
   * on and starts listening there, so a reader who stumbled can correct the
   * ayah without losing the ayat before it.
   */
  // The latest startListening, for retryAyah, which must stay the same function (see positionRef).
  const startListeningRef = useRef(startListening);
  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const retryAyah = useCallback(
    async (ayahIndex: number) => {
      takeRef.current += 1;
      engine.cancel();

      const { startOffset: offset, resultCount } = positionRef.current;
      const rewind = rewindToAyah(ayatWords, offset, resultCount, ayahIndex);
      setIsListening(false);
      setIsCatchingUp(false);
      setStartOffset(rewind.startOffset);
      setResults((previous) => previous.slice(0, rewind.keep));

      const permission = await engine.getPermission();
      if (permission === "granted") {
        void startListeningRef.current({ startOffset: rewind.startOffset, resultCount: rewind.keep });
        return;
      }
      // The dialog's Allow starts the take after React has re-rendered, from the rewound state.
      isRetryPendingRef.current = true;
      setPermissionDialog(permission === "denied" ? "denied" : "ask");
    },
    [ayatWords, engine],
  );

  /**
   * The dock's Start over: clears the whole take and goes back to ayah 1.
   * reset() alone would let the next take start at the ayah in view, so the
   * first ayah is brought on screen; a take that was running goes on from it.
   */
  const startOver = useCallback(() => {
    const wasListening = isListening;
    reset();
    scrollAyahIntoView(ayahNumbers[0]);
    if (wasListening) void startListeningRef.current({ startOffset: 0, resultCount: 0 });
  }, [ayahNumbers, isListening, reset]);

  const setMode = useCallback(
    (nextMode: ReaderMode) => {
      reset();
      setModeState(nextMode);
    },
    [reset],
  );

  const togglePeek = useCallback((ayahIndex: number) => {
    setPeekedAyat((previous) => {
      const next = new Set(previous);

      if (next.has(ayahIndex)) next.delete(ayahIndex);
      else next.add(ayahIndex);

      return next;
    });
  }, []);

  const dismissPermissionDialog = useCallback(() => setPermissionDialog(null), []);
  const togglePeekAll = useCallback(() => setIsPeekingAll((value) => !value), []);

  return {
    mode,
    view,
    isListening,
    isCatchingUp,
    engineState,
    stats,
    results,
    statusLines,
    currentWord,
    currentAyahIndex,
    isPeekingAll,
    peekedAyat,
    permissionDialog,
    setMode,
    prewarmEngine,
    setView,
    toggleMicrophone,
    allowMicrophone,
    dismissPermissionDialog,
    reset,
    startOver,
    retryAyah,
    togglePeek,
    togglePeekAll,
  };
}

export type ReaderSession = ReturnType<typeof useReaderSession>;
