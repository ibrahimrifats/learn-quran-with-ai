import { describe, expect, it } from "vitest";

import { followScrollDelta } from "./follow-scroll";

describe("followScrollDelta", () => {
  const viewport = 1000;

  it("leaves the page still while the word is inside the band", () => {
    expect(followScrollDelta(300, 340, viewport)).toBeNull();
    expect(followScrollDelta(150, 600, viewport)).toBeNull();
  });

  it("scrolls down when the recitation reaches a line below the band", () => {
    expect(followScrollDelta(640, 680, viewport)).toBe(340);
  });

  it("scrolls up when the word is above the band", () => {
    expect(followScrollDelta(-200, -160, viewport)).toBe(-500);
  });

  it("brings back a word far below the screen", () => {
    expect(followScrollDelta(2500, 2540, viewport)).toBe(2200);
  });

  it("does nothing without a viewport", () => {
    expect(followScrollDelta(100, 140, 0)).toBeNull();
  });
});
