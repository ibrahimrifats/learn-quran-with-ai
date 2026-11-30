"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { PermissionDialog, ReaderMode, ReaderView } from "@/lib/reader/reader-types";
import { computeSessionStats, globalWordIndex, indexResultsByWord } from "@/lib/reader/session-stats";
import type { PronunciationEngine, WordResult } from "@/types/pronunciation";

interface UseReaderSessionOptions {
  ayatWords: string[][];
  engine: PronunciationEngine;
  initialMode: ReaderMode;
  onListeningStart?: () => void;
}

export function useReaderSession({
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

  const stats = useMemo(() => computeSessionStats(ayatWords, results), [ayatWords, results]);
  const statusByWord = useMemo(() => indexResultsByWord(results), [results]);

  const currentWord = isListening ? globalWordIndex(ayatWords, results.length) : null;

  useEffect(() => () => engine.stop(), [engine]);

  const stopListening = useCallback(() => {
    engine.stop();
    setIsListening(false);
  }, [engine]);

  const startListening = useCallback(() => {
    const startFromBeginning = stats.isFinished;
    const startPosition = startFromBeginning ? 0 : results.length;
    const startAt = globalWordIndex(ayatWords, startPosition) ?? { ayahIndex: 0, wordIndex: 0 };

    if (startFromBeginning) setResults([]);

    onListeningStart?.();
    setIsListening(true);

    engine.start(
      { ayatWords, startAt },
      {
        onWord: (result) => setResults((previous) => [...previous, result]),
        onEnd: () => setIsListening(false),
      },
    );
  }, [ayatWords, engine, onListeningStart, results.length, stats.isFinished]);

  const toggleMicrophone = useCallback(async () => {
    if (isListening) {
      stopListening();
      return;
    }

    const permission = await engine.getPermission();

    if (permission === "granted") startListening();
    else setPermissionDialog(permission === "denied" ? "denied" : "ask");
  }, [engine, isListening, startListening, stopListening]);

  const allowMicrophone = useCallback(async () => {
    const permission = await engine.requestPermission();

    if (permission === "granted") {
      setPermissionDialog(null);
      startListening();
      return;
    }

    setPermissionDialog("denied");
  }, [engine, startListening]);

  const reset = useCallback(() => {
    stopListening();
    setResults([]);
    setIsPeekingAll(false);
    setPeekedAyat(new Set());
  }, [stopListening]);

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
