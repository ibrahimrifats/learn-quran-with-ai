"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { toPronunciationEngineError } from "@/lib/pronunciation/engine-error";
import type { PermissionDialog, ReaderMode, ReaderView } from "@/lib/reader/reader-types";
import { computeSessionStats, globalWordIndex, indexResultsByWord } from "@/lib/reader/session-stats";
import type {
  EngineErrorReason,
  EngineState,
  PronunciationEngine,
  WordResult,
} from "@/types/pronunciation";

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
  const [results, setResults] = useState<WordResult[]>([]);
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

  const stats = useMemo(() => computeSessionStats(ayatWords, results), [ayatWords, results]);
  const statusByWord = useMemo(() => indexResultsByWord(results), [results]);

  const currentWord = isListening ? globalWordIndex(ayatWords, results.length) : null;

  useEffect(() => () => engine.cancel(), [engine]);

  const handleEngineError = useCallback((reason: EngineErrorReason) => {
    setIsListening(false);

    if (reason === "microphone_denied") {
      setPermissionDialog("denied");
      return;
    }

    setEngineState({ status: "error", reason });
  }, []);

  const prepareEngine = useCallback(() => {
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

    setEngineState((current) =>
      current.status === "ready" ? current : { status: "loading", progress: null },
    );

    return preparingRef.current;
  }, [engine, handleEngineError]);

  const stopListening = useCallback(() => {
    engine.stop();
    setIsListening(false);
  }, [engine]);

  const startListening = useCallback(async () => {
    const take = ++takeRef.current;

    const isReady = await prepareEngine();
    if (!isReady || take !== takeRef.current) return;

    const startFromBeginning = stats.isFinished;
    const startPosition = startFromBeginning ? 0 : results.length;
    const startAt = globalWordIndex(ayatWords, startPosition) ?? { ayahIndex: 0, wordIndex: 0 };

    if (startFromBeginning) setResults([]);

    onListeningStart?.();
    setIsListening(true);

    const isCurrentTake = () => take === takeRef.current;

    engine.start(
      { surahNumber, ayahNumbers, ayatWords, startAt },
      {
        onWord: (result) => {
          if (isCurrentTake()) setResults((previous) => [...previous, result]);
        },
        onEnd: () => {
          if (isCurrentTake()) setIsListening(false);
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
    setResults([]);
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

  return {
    mode,
    view,
    isListening,
    engineState,
    stats,
    statusByWord,
    currentWord,
    isPeekingAll,
    peekedAyat,
    permissionDialog,
    setMode,
    setView,
    toggleMicrophone,
    allowMicrophone,
    dismissPermissionDialog: () => setPermissionDialog(null),
    reset,
    togglePeek,
    togglePeekAll: () => setIsPeekingAll((value) => !value),
  };
}

export type ReaderSession = ReturnType<typeof useReaderSession>;
