"use client";

import { useEffect, useState } from "react";

import { SETUP_PROGRESS, displayedSetupPercent } from "@/lib/pronunciation/setup-progress";

const TICK_MS = 100;

/**
 * Turns the real model-download fraction (0–1, or null when unknown) into
 * the percent the bar shows (see setup-progress.ts). A timer runs only
 * during the simulated middle part; otherwise it re-renders only when the
 * real progress changes. Returns null when nothing is downloading.
 */
export function useSetupProgress(realFraction: number | null, isLoading: boolean): number | null {
  const [simulatedMs, setSimulatedMs] = useState(0);
  const [highest, setHighest] = useState(0);

  const real = (realFraction ?? 0) * 100;
  const isSimulating = isLoading && real > SETUP_PROGRESS.realUntil && real < SETUP_PROGRESS.realFrom;

  useEffect(() => {
    if (!isSimulating) return;
    const timer = window.setInterval(() => setSimulatedMs((ms) => ms + TICK_MS), TICK_MS);
    return () => window.clearInterval(timer);
  }, [isSimulating]);

  // Reset for the next download ("adjust state during render", per React docs).
  if (!isLoading) {
    if (simulatedMs !== 0) setSimulatedMs(0);
    if (highest !== 0) setHighest(0);
    return null;
  }

  const elapsed = real > SETUP_PROGRESS.realUntil ? simulatedMs : null;
  // Never move backwards, even if the real progress dips or restarts.
  const shown = Math.max(highest, displayedSetupPercent(real, elapsed));
  if (shown !== highest) setHighest(shown);
  return shown;
}
