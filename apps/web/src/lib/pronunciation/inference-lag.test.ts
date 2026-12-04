import { describe, expect, it } from "vitest";

import { CatchUpDetector, LagHistogram } from "./inference-lag";

describe("LagHistogram", () => {
  it("has no percentile before the first sample", () => {
    expect(new LagHistogram().percentile(0.95)).toBeNull();
  });

  it("finds p50 and p95 to within one 50 ms bucket", () => {
    const histogram = new LagHistogram();
    for (let lag = 1; lag <= 100; lag += 1) histogram.add(lag * 10); // 10 ms … 1000 ms

    expect(histogram.count).toBe(100);
    expect(histogram.percentile(0.5)).toBe(550); // the 50th sample is 500 ms: bucket 500–550
    expect(histogram.percentile(0.95)).toBe(1000); // the 95th is 950 ms: bucket 950–1000
  });

  it("keeps very long and negative lags in the edge buckets", () => {
    const histogram = new LagHistogram();
    histogram.add(-20);
    histogram.add(60_000);

    expect(histogram.percentile(0.5)).toBe(50);
    expect(histogram.percentile(1)).toBe(10_000);
  });
});

describe("CatchUpDetector", () => {
  it("turns on above the show threshold and off only below the hide threshold", () => {
    const detector = new CatchUpDetector(1500, 800);

    expect(detector.update(1400)).toBe(false);
    expect(detector.update(1600)).toBe(true);
    expect(detector.isBehind).toBe(true);
    expect(detector.update(1000)).toBe(false); // between the thresholds: stays on
    expect(detector.update(700)).toBe(true);
    expect(detector.isBehind).toBe(false);
  });
});
