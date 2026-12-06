import { describe, expect, it } from "vitest";

import { flipDirection, juzOfPage } from "./page-flip";

describe("flipDirection", () => {
  it("turns to the next page on a drag to the right (right-to-left book)", () => {
    expect(flipDirection(120, 10)).toBe(1);
    expect(flipDirection(-120, 10)).toBe(-1);
  });

  it("ignores short or mostly vertical moves", () => {
    expect(flipDirection(30, 0)).toBeNull();
    expect(flipDirection(80, 200)).toBeNull();
  });
});

describe("juzOfPage", () => {
  const starts = [1, 22, 42];

  it("finds the juz a page belongs to", () => {
    expect(juzOfPage(starts, 1)).toBe(1);
    expect(juzOfPage(starts, 21)).toBe(1);
    expect(juzOfPage(starts, 22)).toBe(2);
    expect(juzOfPage(starts, 100)).toBe(3);
  });
});
