"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type PlaybackTarget = "full" | number;

const TICK_SECONDS = 0.2;

/**
 * Drives the "Hear your voice" player with a clock instead of real audio.
 * Replace it with an <audio> element once the engine returns recorded clips;
 * the returned shape (target, position, toggle, stop) can stay the same.
 */
export function useSimulatedPlayback(getDuration: (target: PlaybackTarget) => number) {
  const [target, setTarget] = useState<PlaybackTarget | null>(null);
  const [positionSeconds, setPositionSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const stop = useCallback(() => {
    clearTimer();
    setTarget(null);
    setPositionSeconds(0);
  }, []);

  useEffect(() => clearTimer, []);

  const toggle = useCallback(
    (nextTarget: PlaybackTarget) => {
      const duration = getDuration(nextTarget);

      if (target === nextTarget || duration <= 0) {
        stop();
        return;
      }

      clearTimer();
      setTarget(nextTarget);
      setPositionSeconds(0);

      timerRef.current = setInterval(() => {
        setPositionSeconds((position) => {
          const next = position + TICK_SECONDS;
          if (next < duration) return next;

          clearTimer();
          setTarget(null);
          return 0;
        });
      }, TICK_SECONDS * 1000);
    },
    [getDuration, stop, target],
  );

  return { target, positionSeconds, toggle, stop };
}
