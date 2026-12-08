/**
 * Progress as a union of page ranges: reading the same pages twice, or on two
 * devices, never counts twice. Ranges are inclusive [from, to].
 *
 * Sorting makes merge O(n log n) for n ranges; a month of reading is a few
 * hundred ranges at most.
 */

export type PageRange = readonly [number, number];

export function mergeRanges(ranges: readonly PageRange[]): [number, number][] {
  const sorted = ranges.filter(([from, to]) => to >= from).map(([from, to]) => [from, to] as [number, number]);
  sorted.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    // Touching ranges join too: pages 1–4 and 5–9 are 1–9.
    if (last && range[0] <= last[1] + 1) last[1] = Math.max(last[1], range[1]);
    else merged.push(range);
  }
  return merged;
}

export const countPages = (ranges: readonly PageRange[]) => mergeRanges(ranges).reduce((sum, [from, to]) => sum + to - from + 1, 0);

/** The first page not yet read, from 1; total + 1 when everything is read. */
export function firstUnreadPage(ranges: readonly PageRange[], total: number) {
  let page = 1;
  for (const [from, to] of mergeRanges(ranges)) {
    if (from > page) break;
    page = Math.max(page, to + 1);
  }
  return Math.min(page, total + 1);
}

/** Pages read within [from, to], e.g. one khatm of a multi-khatm plan. */
export const countPagesWithin = (ranges: readonly PageRange[], from: number, to: number) =>
  countPages(ranges.map(([start, end]) => [Math.max(start, from), Math.min(end, to)] as const));
