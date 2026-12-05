/**
 * Where each of the 30 juz begins, as [surah, ayah], in the standard Madani
 * mushaf division (Hafs). Source: quran.com API v4 `/juzs` (verse_mapping),
 * a verified source (INVARIANT 2). Fixed data, so it ships as a constant:
 * under 1 KB, no request.
 */
export const JUZ_STARTS: ReadonlyArray<readonly [surah: number, ayah: number]> = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 83], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

export const JUZ_COUNT = JUZ_STARTS.length;

export interface VerseRef {
  surah: number;
  ayah: number;
}

export interface JuzRange {
  number: number;
  start: VerseRef;
  end: VerseRef;
}

/**
 * First and last ayah of a juz. The last is the ayah before the next juz
 * starts; when that falls on a surah's first ayah, it is the previous
 * surah's last ayah, so `ayahCount` is needed. Null for numbers outside 1–30.
 */
export function juzRange(number: number, ayahCount: (surah: number) => number | undefined): JuzRange | null {
  const start = JUZ_STARTS[number - 1];
  if (!Number.isInteger(number) || !start) return null;

  const next = JUZ_STARTS[number];
  let end: VerseRef;
  if (!next) {
    end = { surah: 114, ayah: ayahCount(114) ?? 6 };
  } else if (next[1] > 1) {
    end = { surah: next[0], ayah: next[1] - 1 };
  } else {
    const previous = next[0] - 1;
    end = { surah: previous, ayah: ayahCount(previous) ?? 1 };
  }

  return { number, start: { surah: start[0], ayah: start[1] }, end };
}
