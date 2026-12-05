"use client";

import { useEffect, useState } from "react";

/**
 * A counter that goes up every `intervalMs` while `isActive`, and is back to
 * 0 the next time it starts. The caller picks the message with `step % n`.
 * The timer runs only while active.
 */
export function useRotatingStep(isActive: boolean, intervalMs: number): number {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isActive) return;
    const timer = window.setInterval(() => setStep((current) => current + 1), intervalMs);
    return () => window.clearInterval(timer);
  }, [isActive, intervalMs]);

  // Start from the first message next time ("adjust state during render", per React docs).
  if (!isActive && step !== 0) setStep(0);
  return isActive ? step : 0;
}
