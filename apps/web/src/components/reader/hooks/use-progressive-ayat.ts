"use client";

import { startTransition, useEffect, useRef, useState } from "react";

/**
 * Ayat in the server HTML: enough to fill the first screens of any surah.
 * Al-Baqarah's 286 rendered rows made a 2.3 MB page that the browser had to
 * parse and hydrate before the first tap could respond.
 */
export const FIRST_RENDER_AYAT = 20;

/**
 * How many ayat rows to render. The server (and the hydrating first client
 * render, which must match it) draws only the first {@link FIRST_RENDER_AYAT};
 * right after hydration the rest follow in a transition, which React renders
 * in small slices, so taps and scrolling stay responsive meanwhile.
 *
 * Only rendering is deferred: the page still carries every ayah as data, so
 * offline pages, the recitation session and translations see the whole
 * surah from the start.
 */
export function useProgressiveAyat(total: number) {
  const [count, setCount] = useState(() => Math.min(total, FIRST_RENDER_AYAT));
  const rendered = Math.min(count, total);
  const isComplete = rendered >= total;
  const startedPartial = useRef(!isComplete);

  useEffect(() => {
    if (count < total) startTransition(() => setCount(total));
  }, [count, total]);

  // A link to "#ayah-200" found no row when the browser looked on load; go there now it exists.
  useEffect(() => {
    if (!isComplete || !startedPartial.current) return;
    startedPartial.current = false;

    const match = /^#ayah-(\d+)$/.exec(window.location.hash);
    const target = match && Number(match[1]) > FIRST_RENDER_AYAT ? document.getElementById(`ayah-${match[1]}`) : null;
    if (target) scrollUntilSettled(target);
  }, [isComplete]);

  return rendered;
}

const MAX_ALIGN_FRAMES = 12;

/**
 * Rows use `content-visibility: auto` (globals.css): off-screen ones are
 * sized by an estimate, and rows near the target take their real height only
 * once the jump has happened, moving the target away. Jump again on the next
 * frames until it stays put.
 */
function scrollUntilSettled(target: HTMLElement, framesLeft = MAX_ALIGN_FRAMES) {
  target.scrollIntoView({ block: "start" });
  const wanted = target.getBoundingClientRect().top;
  if (framesLeft === 0) return;

  // Two frames: rows near the target take their real size during the rendering step after the first.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (Math.abs(target.getBoundingClientRect().top - wanted) >= 1) scrollUntilSettled(target, framesLeft - 1);
    }),
  );
}
