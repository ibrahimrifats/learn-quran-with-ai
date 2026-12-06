"use client";

import { useEffect } from "react";

import { saveLastRead } from "@/hooks/use-on-device-reading";
import { recordAyatSeen } from "@/lib/activity/activity-store";

const SAVE_DELAY_MS = 1000;

/**
 * Remembers the ayah at the top of the screen (on this device only), for the
 * home "Continue reading" card. One IntersectionObserver for all ayat; the
 * write waits until scrolling settles, so fast scrolling costs one write.
 * `renderedCount` re-attaches it when more rows appear (use-progressive-ayat.ts).
 */
export function useLastReadTracker(surahNumber: number, renderedCount: number) {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const visible = new Set<number>();
    let timer: number | undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const ayah = Number((entry.target as HTMLElement).dataset.ayahNumber);
          if (entry.isIntersecting) visible.add(ayah);
          else visible.delete(ayah);
        }

        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (visible.size === 0) return;
          saveLastRead(surahNumber, Math.min(...visible));
          // Ayat the reader stopped on count as read today (dashboard); fast scrolling past doesn't.
          recordAyatSeen(surahNumber, [...visible]);
        }, SAVE_DELAY_MS);
      },
      // The top half of the viewport counts as "being read".
      { rootMargin: "0px 0px -50% 0px" },
    );

    document.querySelectorAll<HTMLElement>("[data-ayah-number]").forEach((element) => observer.observe(element));

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [surahNumber, renderedCount]);
}
