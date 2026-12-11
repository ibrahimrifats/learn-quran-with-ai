/**
 * Keeps the word being recited in a comfortable band of the screen while the
 * reader recites. Pure geometry, so the rule can be tested without a browser.
 *
 * The band leaves room for the top bar above and the floating mic bar below.
 * Nothing moves while the word stays inside it; when the recitation reaches
 * a line below the band (or the word is above it, after the reader scrolled),
 * the page moves so the word sits at TARGET. Scrolling once per line, not
 * once per word, keeps the text still enough to read.
 */
const BAND_TOP = 0.15;
const BAND_BOTTOM = 0.6;
const TARGET = 0.3;

/** Pixels to scroll the page by (positive = down), or null when the word is already well placed. */
export function followScrollDelta(wordTop: number, wordBottom: number, viewportHeight: number): number | null {
  if (viewportHeight <= 0) return null;
  if (wordTop >= viewportHeight * BAND_TOP && wordBottom <= viewportHeight * BAND_BOTTOM) return null;
  return Math.round(wordTop - viewportHeight * TARGET);
}
