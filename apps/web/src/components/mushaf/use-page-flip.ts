"use client";

import { useRouter } from "next/navigation";
import { useEffect, type RefObject } from "react";
import { preload } from "react-dom";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { withLocale } from "@/lib/locale-path";
import { scheduleIdleTask } from "@/lib/offline/idle-task";
import { flipDirection } from "@/lib/mushaf/page-flip";
import type { MushafId } from "@/types/mushaf";

/** Preload the neighbours within this long even on a busy page. */
const PRELOAD_TIMEOUT_MS = 2000;

interface PageFlipOptions {
  mushaf: MushafId;
  page: number;
  pageCount: number;
  /** Font file URL of a page (Madani: one per page; IndoPak: always the same). */
  fontUrl: (page: number) => string;
  swipeTargetRef: RefObject<HTMLElement | null>;
}

/**
 * Turning pages like a printed mushaf, which opens right to left:
 * - keys: ← next page, → previous page;
 * - swipe: drag the page to the right for the next page, left for the previous.
 *
 * Once the browser is idle, the neighbouring pages (their HTML data and
 * fonts) are fetched, so a flip shows the next page at once.
 */
export function usePageFlip({ mushaf, page, pageCount, fontUrl, swipeTargetRef }: PageFlipOptions) {
  const router = useRouter();
  const locale = useCurrentLocale();

  useEffect(() => {
    const hrefOf = (target: number) => withLocale(locale, routes.mushafPage(mushaf, target));
    const go = (step: 1 | -1) => {
      const target = page + step;
      if (target >= 1 && target <= pageCount) router.push(hrefOf(target));
    };

    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "ArrowLeft") go(1);
      if (event.key === "ArrowRight") go(-1);
    };

    let start: { x: number; y: number } | null = null;
    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      start = event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null;
    };
    const handleTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (!start || !touch) return;
      const step = flipDirection(touch.clientX - start.x, touch.clientY - start.y);
      start = null;
      if (step) go(step);
    };

    const swipeTarget = swipeTargetRef.current;
    window.addEventListener("keydown", handleKey);
    swipeTarget?.addEventListener("touchstart", handleTouchStart, { passive: true });
    swipeTarget?.addEventListener("touchend", handleTouchEnd, { passive: true });

    const cancelPreload = scheduleIdleTask(() => {
      for (const neighbour of [page + 1, page - 1]) {
        if (neighbour < 1 || neighbour > pageCount) continue;
        router.prefetch(hrefOf(neighbour));
        preload(fontUrl(neighbour), { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
      }
    }, PRELOAD_TIMEOUT_MS);

    return () => {
      cancelPreload();
      window.removeEventListener("keydown", handleKey);
      swipeTarget?.removeEventListener("touchstart", handleTouchStart);
      swipeTarget?.removeEventListener("touchend", handleTouchEnd);
    };
  }, [locale, mushaf, page, pageCount, fontUrl, router, swipeTargetRef]);
}
