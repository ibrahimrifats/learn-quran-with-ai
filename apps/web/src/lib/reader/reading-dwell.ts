/**
 * On-device silent reading progress tracker (pure logic, no DOM or storage).
 *
 * An ayah counts as read when:
 *  1. It dwells inside the viewport's reading zone for at least its expected
 *     reading time: max(1.5 s, words * 0.35 s), gently scaled by font size; OR
 *  2. Its recitation audio finishes playing; OR
 *  3. The reader explicitly taps "Mark read up to here".
 *
 * Fast scrolling past ayat never counts, and dwelling pauses when the tab is
 * hidden or the reader is idle.
 */

const MIN_DWELL_MS = 1500;
const MS_PER_WORD = 350;
const MAX_DWELL_MS = 15_000;
const BASE_ARABIC_FONT_PX = 28;

/**
 * Expected silent reading dwell time in ms for an ayah.
 * Larger Arabic font sizes scale slightly upward (readers scanning larger text
 * tend to read slower or need more vertical scanning); clamped to [0.85, 1.25].
 */
export function expectedReadMs(wordCount: number, arabicFontSizePx?: number | null): number {
  const words = Math.max(1, wordCount);
  const raw = Math.max(MIN_DWELL_MS, words * MS_PER_WORD);
  const fontScale =
    arabicFontSizePx && Number.isFinite(arabicFontSizePx)
      ? Math.min(1.25, Math.max(0.85, arabicFontSizePx / BASE_ARABIC_FONT_PX))
      : 1;
  return Math.min(MAX_DWELL_MS, Math.round(raw * fontScale));
}

export interface DwellTracker {
  enter: (ayah: number, wordCount: number, atMs: number) => void;
  leave: (ayah: number, atMs: number) => void;
  pause: (atMs: number) => void;
  resume: (atMs: number) => void;
  /** Evaluates active ayat at `atMs` and returns any newly counted ayah numbers in ascending order. */
  flush: (atMs: number) => number[];
  /** Marks an ayah as read immediately when its recitation audio finishes. */
  markAudioCompleted: (ayah: number) => number[];
  /** Marks ayat 1..ayah as read immediately (explicit "Mark read up to here"). */
  markUpTo: (ayah: number) => number[];
  /** Returns the furthest ayah number counted so far (0 if none). */
  furthest: () => number;
  /** Returns ms until the earliest active uncounted ayah reaches its threshold, or null if none. */
  nextCheckDelayMs: (atMs: number) => number | null;
}

export function createDwellTracker(arabicFontSizePx?: number | null): DwellTracker {
  const active = new Map<number, { enteredAt: number; thresholdMs: number }>();
  const accumulated = new Map<number, number>();
  const counted = new Set<number>();
  let furthestAyah = 0;
  let paused = false;

  const commitAyah = (ayah: number, out: number[]) => {
    if (counted.has(ayah)) return;
    counted.add(ayah);
    accumulated.delete(ayah);
    active.delete(ayah);
    if (ayah > furthestAyah) furthestAyah = ayah;
    out.push(ayah);
  };

  const bankTime = (ayah: number, atMs: number) => {
    const entry = active.get(ayah);
    if (!entry || paused) return;
    const elapsed = Math.max(0, atMs - entry.enteredAt);
    accumulated.set(ayah, (accumulated.get(ayah) ?? 0) + elapsed);
    entry.enteredAt = atMs;
  };

  return {
    enter(ayah, wordCount, atMs) {
      if (counted.has(ayah) || active.has(ayah)) return;
      active.set(ayah, { enteredAt: atMs, thresholdMs: expectedReadMs(wordCount, arabicFontSizePx) });
    },

    leave(ayah, atMs) {
      if (!active.has(ayah)) return;
      bankTime(ayah, atMs);
      active.delete(ayah);
    },

    pause(atMs) {
      if (paused) return;
      for (const ayah of active.keys()) bankTime(ayah, atMs);
      paused = true;
    },

    resume(atMs) {
      if (!paused) return;
      paused = false;
      for (const entry of active.values()) entry.enteredAt = atMs;
    },

    flush(atMs) {
      if (paused || active.size === 0) return [];
      const newlyCounted: number[] = [];
      for (const [ayah, entry] of [...active.entries()]) {
        const total = (accumulated.get(ayah) ?? 0) + Math.max(0, atMs - entry.enteredAt);
        if (total >= entry.thresholdMs) commitAyah(ayah, newlyCounted);
      }
      return newlyCounted.sort((a, b) => a - b);
    },

    markAudioCompleted(ayah) {
      if (ayah < 1) return [];
      const out: number[] = [];
      commitAyah(ayah, out);
      return out;
    },

    markUpTo(ayah) {
      const out: number[] = [];
      for (let i = 1; i <= ayah; i++) commitAyah(i, out);
      return out;
    },

    furthest: () => furthestAyah,

    nextCheckDelayMs(atMs) {
      if (paused || active.size === 0) return null;
      let minRemaining = Infinity;
      for (const [ayah, entry] of active.entries()) {
        const total = (accumulated.get(ayah) ?? 0) + Math.max(0, atMs - entry.enteredAt);
        const remaining = Math.max(0, entry.thresholdMs - total);
        if (remaining < minRemaining) minRemaining = remaining;
      }
      return Number.isFinite(minRemaining) ? Math.ceil(minRemaining) : null;
    },
  };
}
