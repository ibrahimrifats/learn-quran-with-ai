import { describe, expect, it } from "vitest";

import type { WordResult, WordStatus } from "@/types/pronunciation";

import { statusAt, statusLinesByAyah } from "./session-stats";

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
