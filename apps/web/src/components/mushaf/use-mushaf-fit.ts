"use client";

import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";

/** Waiting longer than this for the page font means the network failed. */
const FONT_TIMEOUT_MS = 10_000;
/** After fitting, a line filled at least this much is spread edge to edge; shorter ones are centred (ends of surahs). */
const SPREAD_FROM = 0.7;
/** The longest line ends up this wide; the script may grow or shrink within the limits to get there. */
const LONGEST_LINE_FILL = 0.98;
const MIN_SCALE = 0.5;
const MAX_SCALE = 1.2;

type FitState = "loading" | "ready" | "failed";

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

/**
 * Lays the words out like print once the page font is ready:
 *
 * 1. Every line is measured at its natural width (words centred).
 * 2. The whole page's script is scaled so the longest line fills the width
 *    (one factor for all lines, so the script keeps one size, as in print).
 * 3. Full lines are spread edge to edge; short ones stay centred.
 *
 * All sizes are relative to the page width (cqw), so the result holds when
 * the window is resized. O(lines) DOM reads, once per page.
 */
export function useMushafFit(rootRef: RefObject<HTMLElement | null>, fontFamily: string, isOpening: boolean) {
  const [state, setState] = useState<FitState>("loading");
  const [attempt, setAttempt] = useState(0);

  const fit = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;

    const lines = [...root.querySelectorAll<HTMLElement>("[data-mushaf-line]")];
    const boxes = lines.map((line) => line.querySelector<HTMLElement>("[data-mushaf-words]"));
    boxes.forEach((box) => box?.removeAttribute("data-spread"));
    root.style.setProperty("--mushaf-fit", "1");

    const widths = lines.map((line, index) => ({ line: line.clientWidth, words: boxes[index]?.scrollWidth ?? 0 }));
    const longest = Math.max(0, ...widths.map(({ line, words }) => (line > 0 ? words / line : 0)));
    const scale = longest > 0 ? Math.min(MAX_SCALE, Math.max(MIN_SCALE, LONGEST_LINE_FILL / longest)) : 1;
    root.style.setProperty("--mushaf-fit", String(scale));

    widths.forEach(({ line, words }, index) => {
      const fill = line > 0 ? (words * scale) / line : 0;
      if (!isOpening && fill >= SPREAD_FROM) boxes[index]?.setAttribute("data-spread", "");
    });
  }, [rootRef, isOpening]);

  useEffect(() => {
    let cancelled = false;
    // The page's @font-face is declared in its HTML; this waits for that file.
    withTimeout(document.fonts.load(`1em "${fontFamily}"`), FONT_TIMEOUT_MS)
      .then((faces) => {
        if (cancelled) return;
        if (faces.length === 0) throw new Error("font not loaded");
        setState("ready");
      })
      .catch(() => !cancelled && setState("failed"));
    return () => {
      cancelled = true;
    };
  }, [fontFamily, attempt]);

  // After the ready render, before paint: the reader never sees unfitted lines.
  useLayoutEffect(() => {
    if (state === "ready") fit();
  }, [state, fit]);

  const retry = useCallback(() => {
    setState("loading");
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
