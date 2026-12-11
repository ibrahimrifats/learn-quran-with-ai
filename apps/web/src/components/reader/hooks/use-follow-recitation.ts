"use client";

import { useEffect, useRef } from "react";

import { followScrollDelta } from "@/lib/reader/follow-scroll";

/** After the reader scrolls by hand, following waits this long, so it never fights them. */
const MANUAL_SCROLL_PAUSE_MS = 4000;
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

interface WordPosition {
  ayahIndex: number;
  wordIndex: number;
}

/**
 * While the learner recites (Read with AI, Memorize), the page follows the
 * word the model expects next (the one marked data-current-word), line by
 * line, so they don't have to scroll while reciting.
 *
 * Manual scrolling still works: a wheel, touch or scroll key pauses following
 * for a few seconds. Only those inputs count, not scroll events, because our
 * own smooth scroll fires scroll events too and would pause itself.
 */
export function useFollowRecitation(isListening: boolean, currentWord: WordPosition | null) {
  const pausedUntilRef = useRef(0);

  useEffect(() => {
    if (!isListening) return;

    const pause = () => {
      pausedUntilRef.current = performance.now() + MANUAL_SCROLL_PAUSE_MS;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) pause();
    };

    window.addEventListener("wheel", pause, { passive: true });
    window.addEventListener("touchmove", pause, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", pause);
      window.removeEventListener("touchmove", pause);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isListening]);

  const ayahIndex = currentWord?.ayahIndex;
  const wordIndex = currentWord?.wordIndex;

  useEffect(() => {
    if (!isListening || ayahIndex === undefined || wordIndex === undefined) return;
    if (performance.now() < pausedUntilRef.current) return;

    // After React has painted the new current word, so its position is real.
    const frame = window.requestAnimationFrame(() => {
      const word = document.querySelector<HTMLElement>("[data-current-word]");
      if (!word) return;

      const rect = word.getBoundingClientRect();
      const delta = followScrollDelta(rect.top, rect.bottom, window.innerHeight);
      if (delta === null) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: delta, behavior: reduceMotion ? "auto" : "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isListening, ayahIndex, wordIndex]);
}
