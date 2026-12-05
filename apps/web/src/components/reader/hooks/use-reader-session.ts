"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { recordRecitationCheck } from "@/lib/feedback/engagement";
import { toPronunciationEngineError } from "@/lib/pronunciation/engine-error";
import type { PermissionDialog, ReaderMode, ReaderView } from "@/lib/reader/reader-types";
import { readStartAyahInView } from "@/lib/reader/visible-ayah";
import {
  computeSessionStats,
  globalWordIndex,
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

  const stats = useMemo(() => computeSessionStats(ayatWords, results, startOffset), [ayatWords, results, startOffset]);
  const statusLines = useMemo(() => statusLinesByAyah(results), [results]);

  const currentWord = isListening ? globalWordIndex(ayatWords, startOffset + results.length) : null;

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

  // A download cut short by a reload or a closed tab goes on by itself, with
  // the same progress bar, from where it stopped. Otherwise open the model
  // while the reader looks at the page, in every mode: a reader in "Follow
  // along" often switches to Read with AI next. prewarm() only opens a model
  // that is already on the device; it never downloads.
  useEffect(() => {
    if (!navigator.onLine || !engine.hasUnfinishedDownload?.()) {
      engine.prewarm?.();
      return;
    }
    // After the first paint, so the page shows before the download resumes.
    const timer = window.setTimeout(() => void prepareEngine(), 0);
    return () => window.clearTimeout(timer);
  }, [engine, prepareEngine]);

  const stopListening = useCallback(() => {
    engine.stop();
    setIsListening(false);
  }, [engine]);

  const startListening = useCallback(async () => {
    const take = ++takeRef.current;

    const isReady = await prepareEngine();
    if (!isReady || take !== takeRef.current) return;

    // Where to begin. A take that stopped part-way continues if its next word
    // is still on screen; otherwise the check starts at the ayah in view, so a
    // reader who scrolled to ayah 70 is not judged against ayah 1.
    const hasUnfinishedTake = results.length > 0 && !stats.isFinished;
    const resumePosition = startOffset + results.length;
    const resumeAyah = hasUnfinishedTake ? (globalWordIndex(ayatWords, resumePosition)?.ayahIndex ?? null) : null;
    const ayahInView = readStartAyahInView(resumeAyah);

    const isContinuing = hasUnfinishedTake && (ayahInView === null || ayahInView === resumeAyah);
    const startPosition = isContinuing ? resumePosition : wordsBeforeAyah(ayatWords, ayahInView ?? 0);
    const startAt = globalWordIndex(ayatWords, startPosition) ?? { ayahIndex: 0, wordIndex: 0 };

    if (!isContinuing) {
      setStartOffset(startPosition);
      if (results.length > 0) setResults([]);
    }

    onListeningStart?.();
    setIsListening(true);

    const isCurrentTake = () => take === takeRef.current;
    let wordsInTake = 0;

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
          // Counts toward the (local-only) feedback prompt: a real check, not an empty take.
          if (wordsInTake > 0) recordRecitationCheck();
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

    if (engineState.status === "loading") return;

    const permission = await engine.getPermission();

    if (permission === "granted") void startListening();
    else setPermissionDialog(permission === "denied" ? "denied" : "ask");
  }, [engine, engineState.status, isListening, startListening, stopListening]);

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
    engine.cancel();

    setIsListening(false);
    setIsCatchingUp(false);
    setResults([]);
    setStartOffset(0);
    setIsPeekingAll(false);
    setPeekedAyat(new Set());
  }, [engine]);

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
    isPeekingAll,
    peekedAyat,
    permissionDialog,
    setMode,
    setView,
    toggleMicrophone,
    allowMicrophone,
    dismissPermissionDialog,
    reset,
    togglePeek,
    togglePeekAll,
  };
}

export type ReaderSession = ReturnType<typeof useReaderSession>;
