/** A swipe shorter than this, or more vertical than horizontal, is a scroll or a tap. */
const MIN_SWIPE_PX = 60;

/**
 * Which way a swipe turns the page. A mushaf opens right to left, so
 * dragging the page to the right brings the next page (+1), as in print and
 * other Quran apps; to the left, the previous one (-1).
 */
export function flipDirection(dx: number, dy: number): 1 | -1 | null {
  if (Math.abs(dx) < MIN_SWIPE_PX || Math.abs(dy) > Math.abs(dx)) return null;
  return dx > 0 ? 1 : -1;
}

/** Juz of a page from the juz start pages (index 0 = juz 1). */
export function juzOfPage(juzStart: number[], page: number) {
  let juz = 1;
  juzStart.forEach((start, index) => {
    if (start <= page) juz = index + 1;
  });
  return juz;
}
