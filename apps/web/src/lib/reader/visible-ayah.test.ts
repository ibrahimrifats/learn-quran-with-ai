import { describe, expect, it } from "vitest";

import { firstVisibleAyahIndex, isAyahVisible, type AyahBox } from "./visible-ayah";

// A 800px-tall screen; each ayah is 200px tall, stacked from y = -300.
const boxes: AyahBox[] = [0, 1, 2, 3, 4, 5].map((ayahIndex) => ({
  ayahIndex,
  top: -300 + ayahIndex * 200,
  bottom: -100 + ayahIndex * 200,
}));

describe("firstVisibleAyahIndex", () => {
  it("returns ayah 0 at the top of the page", () => {
    const top = boxes.map((box) => ({ ...box, top: box.top + 300, bottom: box.bottom + 300 }));
    expect(firstVisibleAyahIndex(top, 0, 800)).toBe(0);
  });

  it("skips an ayah that only peeks in at the top", () => {
    // ayah 1 spans -100..100: 100px visible of 200 (50%) -> counts. ayah 0 spans -300..-100: hidden.
    expect(firstVisibleAyahIndex(boxes, 0, 800)).toBe(1);
  });

  it("ignores a sliver of the previous ayah", () => {
    const scrolled = boxes.map((box) => ({ ...box, top: box.top - 170, bottom: box.bottom - 170 }));
    // ayah 1 now spans -270..-70 (hidden); ayah 2 spans -70..130: 130px visible (65%).
    expect(firstVisibleAyahIndex(scrolled, 0, 800)).toBe(2);
  });

  it("handles an ayah taller than the screen", () => {
    expect(firstVisibleAyahIndex([{ ayahIndex: 7, top: -500, bottom: 2000 }], 0, 800)).toBe(7);
  });

  it("falls back to the first ayah below the screen", () => {
    expect(firstVisibleAyahIndex([{ ayahIndex: 3, top: 900, bottom: 1100 }], 0, 800)).toBe(3);
  });

  it("falls back to ayah 0 with no boxes", () => {
    expect(firstVisibleAyahIndex([], 0, 800)).toBe(0);
  });
});

describe("isAyahVisible", () => {
  it("is true only when some part is on screen", () => {
    expect(isAyahVisible(boxes, 1, 0, 800)).toBe(true);
    expect(isAyahVisible(boxes, 0, 0, 800)).toBe(false);
    expect(isAyahVisible(boxes, 99, 0, 800)).toBe(false);
  });
});
