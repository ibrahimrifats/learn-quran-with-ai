/**
 * Finds the ayah the reader is looking at, so a recitation check can start
 * there instead of always at ayah 1. Pure geometry: the DOM reading lives in
 * `readAyahBoxes`, so the rule can be tested without a browser.
 */

export interface AyahBox {
  ayahIndex: number;
  top: number;
  bottom: number;
}

/** An ayah counts as "in view" when this much of it (or this many px) is on screen. */
const MIN_VISIBLE_SHARE = 0.4;
const MIN_VISIBLE_PX = 160;

function visiblePixels(box: AyahBox, viewportTop: number, viewportBottom: number) {
  return Math.max(0, Math.min(box.bottom, viewportBottom) - Math.max(box.top, viewportTop));
}

function isMostlyVisible(box: AyahBox, viewportTop: number, viewportBottom: number) {
  const needed = Math.min((box.bottom - box.top) * MIN_VISIBLE_SHARE, MIN_VISIBLE_PX);
  return visiblePixels(box, viewportTop, viewportBottom) >= Math.max(1, needed);
}

/**
 * The first ayah (top to bottom) that is mostly on screen. A sliver of the
 * previous ayah peeking in at the top does not count. If nothing is on
 * screen, the first ayah below the viewport; if there is none, ayah 1.
 *
 * `boxes` must be in reading order. Time O(n), once per press of the mic.
 */
export function firstVisibleAyahIndex(boxes: AyahBox[], viewportTop: number, viewportBottom: number): number {
  const visible = boxes.find((box) => isMostlyVisible(box, viewportTop, viewportBottom));
  if (visible) return visible.ayahIndex;

  const below = boxes.find((box) => box.top >= viewportBottom);
  return below?.ayahIndex ?? boxes[0]?.ayahIndex ?? 0;
}

export function isAyahVisible(boxes: AyahBox[], ayahIndex: number, viewportTop: number, viewportBottom: number) {
  const box = boxes.find((candidate) => candidate.ayahIndex === ayahIndex);
  return box ? visiblePixels(box, viewportTop, viewportBottom) > 0 : false;
}

/** Reads every ayah's position once. Reading is cheap (one layout pass). */
export function readAyahBoxes(root: ParentNode = document): AyahBox[] {
  const boxes: AyahBox[] = [];

  root.querySelectorAll<HTMLElement>("[data-ayah-index]").forEach((element) => {
    const ayahIndex = Number(element.dataset.ayahIndex);
    if (!Number.isInteger(ayahIndex)) return;

    const rect = element.getBoundingClientRect();
    boxes.push({ ayahIndex, top: rect.top, bottom: rect.bottom });
  });

  return boxes.sort((a, b) => a.ayahIndex - b.ayahIndex);
}

/** The ayah in view right now, or null when the page shows no ayat (e.g. not rendered yet). */
export function readStartAyahInView(resumeAyahIndex: number | null): number | null {
  const boxes = readAyahBoxes();
  if (boxes.length === 0) return null;

  const viewportTop = 0;
  const viewportBottom = window.innerHeight;

  // Continuing a take whose next word is still on screen: keep going from there.
  if (resumeAyahIndex !== null && isAyahVisible(boxes, resumeAyahIndex, viewportTop, viewportBottom)) {
    return resumeAyahIndex;
  }

  return firstVisibleAyahIndex(boxes, viewportTop, viewportBottom);
}
