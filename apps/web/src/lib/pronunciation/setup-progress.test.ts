import { describe, expect, it } from "vitest";

import { displayedSetupPercent } from "./setup-progress";

describe("displayedSetupPercent", () => {
  it("fills the first 20% in the intro, before any real progress", () => {
    expect(displayedSetupPercent(0, 0, 0)).toBe(0);
    expect(displayedSetupPercent(0, 1500, 0)).toBe(10);
    expect(displayedSetupPercent(0, 3000, 0)).toBe(20);
  });

  it("maps the real download onto the other 80%", () => {
    expect(displayedSetupPercent(50, 10_000, 0)).toBe(60);
    expect(displayedSetupPercent(90, 10_000, 0)).toBe(92);
  });

  it("adds real progress during the intro instead of waiting for it", () => {
    expect(displayedSetupPercent(25, 1500, 0)).toBe(30);
  });

  it("keeps creeping between real updates, but only a few points", () => {
    expect(displayedSetupPercent(50, 10_000, 5000)).toBe(63);
    expect(displayedSetupPercent(50, 10_000, 600_000)).toBe(65);
  });

  it("does not creep during the intro", () => {
    expect(displayedSetupPercent(0, 1500, 1500)).toBe(10);
  });

  it("reaches 100% only with the real download", () => {
    expect(displayedSetupPercent(99.9, 60_000, 600_000)).toBe(99);
    expect(displayedSetupPercent(100, 60_000, 0)).toBe(100);
  });
});
