"use client";

import { useEffect, useRef } from "react";

import type { ActivityKind } from "@/lib/activity/activity-log";
import { recordActiveTime } from "@/lib/activity/activity-store";

const TICK_MS = 15_000;
/** No scroll, tap or key for this long, and nothing playing: the reader has stepped away. */
const IDLE_MS = 60_000;
const INPUT_EVENTS = ["pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;

/**
 * Counts active time on a surah for the reader's dashboard (on this device
 * only). Every 15 s it adds 15 s, but only while the tab is visible and the
 * reader did something in the last minute, or audio or the mic is on. A tab
 * left open overnight adds nothing.
 *
 * One interval and passive listeners: one small localStorage write per tick,
 * none while idle or hidden. `kind` and `isBusy` are read through refs, so
 * switching tabs doesn't restart the timer.
 */
export function useActivityTracker(surahNumber: number, kind: ActivityKind, isBusy: () => boolean) {
  const kindRef = useRef(kind);
  const isBusyRef = useRef(isBusy);

  useEffect(() => {
    kindRef.current = kind;
    isBusyRef.current = isBusy;
  });

  useEffect(() => {
    let lastInputAt = Date.now();
    const markActive = () => {
      lastInputAt = Date.now();
    };
    // Capture phase: scrolling inside any element counts, not just the window.
    const options = { capture: true, passive: true } as const;
    INPUT_EVENTS.forEach((event) => window.addEventListener(event, markActive, options));

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastInputAt > IDLE_MS && !isBusyRef.current()) return;
      recordActiveTime(surahNumber, kindRef.current, TICK_MS / 1000);
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
      INPUT_EVENTS.forEach((event) => window.removeEventListener(event, markActive, options));
    };
  }, [surahNumber]);
}
