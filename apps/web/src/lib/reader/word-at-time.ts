import type { WordTiming } from "@/types/recitation-timing";

/**
 * Which word is being recited at `ms` into the ayah's audio: the last word
 * that has started. Binary search, O(log n) for n words (n ≤ 129), so it is
 * cheap enough to run on every animation frame.
 *
 * Zero-length slots are marker tokens (۞, ۩) that are not recited, so the
 * real word before them is returned instead. Null before the first word.
 */
export function wordIndexAt(words: WordTiming[], ms: number): number | null {
  let low = 0;
  let high = words.length - 1;
  let found = -1;

  while (low <= high) {
    const middle = (low + high) >> 1;

    if (words[middle][0] <= ms) {
      found = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  while (found >= 0 && words[found][0] === words[found][1]) found -= 1;

  return found >= 0 ? found : null;
}
