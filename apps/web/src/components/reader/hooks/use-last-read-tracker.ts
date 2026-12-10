"use client";

import { useEffect, useRef } from "react";

import { saveLastRead } from "@/hooks/use-on-device-reading";
import { recordAyatSeen } from "@/lib/activity/activity-store";
import { recordRamadanAyat } from "@/lib/ramadan/ramadan-tracking";
import { createDwellTracker } from "@/lib/reader/reading-dwell";

const IDLE_PAUSE_MS = 60_000;

/**
 * Tracks silent reading progress on this device only (no server, no camera,
 * no per-frame work).
 *
 * Uses one IntersectionObserver over the middle reading band of the viewport
 * and counts an ayah only after it dwells for at least its expected reading
 * time (`reading-dwell.ts`), pausing whenever the tab is hidden or idle.
 */
export function useLastReadTracker(
  surahNumber: number,
  renderedCount: number,
  ayahWordCounts?: readonly number[],
  arabicFontSizePx?: number | null,
  /** Off in the mic modes, where the recitation saves the position instead. */
  savesPosition = true,
) {
  // A ref, so switching mode doesn't rebuild the observer and lose dwell time.
  const savesPositionRef = useRef(savesPosition);
  useEffect(() => {
    savesPositionRef.current = savesPosition;
  }, [savesPosition]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const tracker = createDwellTracker(arabicFontSizePx);
    let checkTimer: number | undefined;
    let idleTimer: number | undefined;

    const scheduleCheck = () => {
      window.clearTimeout(checkTimer);
      const delay = tracker.nextCheckDelayMs(Date.now());
      if (delay === null) return;
      checkTimer = window.setTimeout(() => {
        const newlyCounted = tracker.flush(Date.now());
        if (newlyCounted.length > 0) {
          if (savesPositionRef.current) saveLastRead(surahNumber, tracker.furthest());
          recordAyatSeen(surahNumber, newlyCounted);
          void recordRamadanAyat(surahNumber, newlyCounted, "reader");
        }
        scheduleCheck();
      }, Math.max(100, delay));
    };

    const resetIdle = () => {
      if (!document.hidden) {
        tracker.resume(Date.now());
        scheduleCheck();
      }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        tracker.pause(Date.now());
        window.clearTimeout(checkTimer);
      }, IDLE_PAUSE_MS);
    };

    const onVisibility = () => {
      if (document.hidden) {
        tracker.pause(Date.now());
        window.clearTimeout(checkTimer);
      } else {
        resetIdle();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const now = Date.now();
        for (const entry of entries) {
          const ayah = Number((entry.target as HTMLElement).dataset.ayahNumber);
          if (!Number.isInteger(ayah) || ayah < 1) continue;
          if (entry.isIntersecting) {
            const words = ayahWordCounts?.[ayah - 1] ?? 8;
            tracker.enter(ayah, words, now);
          } else {
            tracker.leave(ayah, now);
          }
        }
        scheduleCheck();
      },
      // Middle reading band of the viewport: avoids counting ayat barely peeking at the edges.
      { rootMargin: "-15% 0px -30% 0px" },
    );

    document.querySelectorAll<HTMLElement>("[data-ayah-number]").forEach((element) => observer.observe(element));
    document.addEventListener("visibilitychange", onVisibility);
    const activityEvents = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const eventName of activityEvents) window.addEventListener(eventName, resetIdle, { passive: true });
    resetIdle();

    return () => {
      window.clearTimeout(checkTimer);
      window.clearTimeout(idleTimer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      for (const eventName of activityEvents) window.removeEventListener(eventName, resetIdle);
    };
  }, [surahNumber, renderedCount, ayahWordCounts, arabicFontSizePx]);
}
