import { describe, expect, it } from "vitest";

import type { WordResult, WordStatus } from "@/types/pronunciation";

import { nextAyahIndexAfter, rewindToAyah, statusAt, statusLinesByAyah } from "./session-stats";

const heard = (ayahIndex: number, wordIndex: number, status: WordStatus): WordResult => ({
  ayahIndex,
  wordIndex,
  status,
  durationSeconds: 0.4,
});

describe("statusLinesByAyah", () => {
  it("encodes each ayah's statuses as one character per word", () => {
    const lines = statusLinesByAyah([heard(0, 0, "correct"), heard(0, 1, "wrong"), heard(0, 3, "skipped"), heard(2, 0, "correct")]);

    expect(lines.get(0)).toBe("cw-s");
    expect(lines.get(1)).toBeUndefined();
    expect(lines.get(2)).toBe("c");
  });

  it("gives an unchanged ayah an equal string, so its memoised row skips rendering", () => {
    const before = statusLinesByAyah([heard(0, 0, "correct"), heard(1, 0, "correct")]);
    const after = statusLinesByAyah([heard(0, 0, "correct"), heard(1, 0, "correct"), heard(1, 1, "wrong")]);

    expect(after.get(0)).toBe(before.get(0));
    expect(after.get(1)).not.toBe(before.get(1));
  });
});

describe("statusAt", () => {
  it("decodes a word's status", () => {
    expect(statusAt("cw-s", 0)).toBe("correct");
    expect(statusAt("cw-s", 1)).toBe("wrong");
    expect(statusAt("cw-s", 2)).toBeUndefined();
    expect(statusAt("cw-s", 3)).toBe("skipped");
    expect(statusAt("cw-s", 9)).toBeUndefined();
    expect(statusAt(undefined, 0)).toBeUndefined();
  });
});

// Three ayat of 3, 2 and 4 words: global positions 0-2, 3-4, 5-8.
const words = [["a", "b", "c"], ["d", "e"], ["f", "g", "h", "i"]];

describe("rewindToAyah", () => {
  it("keeps the words before the ayah and drops the rest", () => {
    // Take began at 0 and heard 7 words (into ayah 3): rewind to ayah 2.
    expect(rewindToAyah(words, 0, 7, 1)).toEqual({ startOffset: 0, keep: 3 });
  });

  it("rewinds to the ayah in progress when asked for the current one", () => {
    expect(rewindToAyah(words, 0, 7, 2)).toEqual({ startOffset: 0, keep: 5 });
  });

  it("moves the start back when the ayah is before where the take began", () => {
    expect(rewindToAyah(words, 5, 2, 0)).toEqual({ startOffset: 0, keep: 0 });
    expect(rewindToAyah(words, 5, 2, 2)).toEqual({ startOffset: 5, keep: 0 });
  });

  it("never keeps more results than there are", () => {
    expect(rewindToAyah(words, 0, 2, 2)).toEqual({ startOffset: 0, keep: 2 });
  });
});

describe("nextAyahIndexAfter", () => {
  it("is null when nothing was read", () => {
    expect(nextAyahIndexAfter(words, 0, 0)).toBeNull();
    expect(nextAyahIndexAfter(words, 3, 0)).toBeNull();
  });

  it("is the next ayah when the take stopped at an ayah's end", () => {
    expect(nextAyahIndexAfter(words, 0, 3)).toBe(1);
  });

  it("is the ayah in progress when the take stopped mid-ayah", () => {
    expect(nextAyahIndexAfter(words, 3, 3)).toBe(2);
  });

  it("is the last ayah once the surah is finished", () => {
    expect(nextAyahIndexAfter(words, 0, 9)).toBe(2);
  });
});
