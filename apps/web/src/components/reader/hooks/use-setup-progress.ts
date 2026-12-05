"use client";

import { useEffect, useRef, useState } from "react";

import { displayedSetupPercent } from "@/lib/pronunciation/setup-progress";

/** Five updates a second: smooth with the bar's CSS transition, and one cheap re-render each. */
const TICK_MS = 200;

/**
 * Turns the real model-download fraction (0–1, or null when unknown) into
 * the percent the bar shows (see setup-progress.ts). While the download runs
 * a timer ticks, so the intro and the creep keep the bar moving even when the
 * network sends nothing for a while. Returns null when nothing is downloading.
 */
export function useSetupProgress(realFraction: number | null, isLoading: boolean): number | null {
  const isDownloading = isLoading && realFraction !== null;
  const [shown, setShown] = useState<number | null>(null);

  // Read by the timer, so a new fraction doesn't restart it.
  const realRef = useRef(0);
  useEffect(() => {
    realRef.current = (realFraction ?? 0) * 100;
  }, [realFraction]);

  useEffect(() => {
    if (!isDownloading) return;

    const startedAt = performance.now();
    let last = { value: realRef.current, at: startedAt };
    let highest = 0;

    const timer = window.setInterval(() => {
      const now = performance.now();
      const real = realRef.current;
      if (real !== last.value) last = { value: real, at: now };

      // Never move backwards, even if the real progress dips or restarts.
      highest = Math.max(highest, displayedSetupPercent(real, now - startedAt, now - last.at));
      setShown(highest);
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
      setShown(null);
    };
  }, [isDownloading]);

  return isDownloading ? (shown ?? 0) : null;
}
