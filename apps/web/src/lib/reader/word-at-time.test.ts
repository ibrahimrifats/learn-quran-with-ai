import { describe, expect, it } from "vitest";

import type { WordTiming } from "@/types/recitation-timing";

import { wordIndexAt } from "./word-at-time";

const words: WordTiming[] = [
  [100, 500],
  [500, 900],
  [900, 1400],
];

describe("wordIndexAt", () => {
  it("finds the word being recited", () => {
    expect(wordIndexAt(words, 100)).toBe(0);
    expect(wordIndexAt(words, 499)).toBe(0);
    expect(wordIndexAt(words, 500)).toBe(1);
    expect(wordIndexAt(words, 1000)).toBe(2);
  });

  it("is null before the first word and keeps the last word after the end", () => {
    expect(wordIndexAt(words, 50)).toBeNull();
    expect(wordIndexAt(words, 5000)).toBe(2);
  });

  it("never lands on a marker token (zero-length slot)", () => {
    // "word ۞ word": the marker sits at the next word's start.
    const withMarker: WordTiming[] = [
      [0, 400],
      [400, 400],
      [400, 800],
    ];

    expect(wordIndexAt(withMarker, 450)).toBe(2);
    // A trailing marker falls back to the real last word.
    expect(wordIndexAt([[0, 400], [400, 400]], 450)).toBe(0);
  });

  it("handles an empty ayah", () => {
    expect(wordIndexAt([], 100)).toBeNull();
  });
});
