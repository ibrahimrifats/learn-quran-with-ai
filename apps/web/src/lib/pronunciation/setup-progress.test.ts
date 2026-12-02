import { describe, expect, it } from "vitest";

import { displayedSetupPercent } from "./setup-progress";

describe("displayedSetupPercent", () => {
  it("shows the real value up to 10%", () => {
    expect(displayedSetupPercent(0, null)).toBe(0);
    expect(displayedSetupPercent(7, null)).toBe(7);
  });

  it("jumps to 20% and climbs quickly to 80% in the middle", () => {
    expect(displayedSetupPercent(12, 0)).toBe(20);
    expect(displayedSetupPercent(15, 2000)).toBe(50);
    expect(displayedSetupPercent(30, 10_000)).toBe(80);
  });

  it("never passes 80% until the real download reaches 81%", () => {
    expect(displayedSetupPercent(79, 60_000)).toBe(80);
  });

  it("lets a fast real download win over the simulation", () => {
    expect(displayedSetupPercent(70, 0)).toBe(70);
  });

  it("shows the real value from 81% to 100%", () => {
    expect(displayedSetupPercent(81, 1000)).toBe(81);
    expect(displayedSetupPercent(100, 1000)).toBe(100);
  });
});
