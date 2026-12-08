import { describe, expect, it } from "vitest";

import { createDwellTracker, expectedReadMs } from "./reading-dwell";

describe("reading dwell tracker", () => {
  it("computes expected reading time with 1.5s floor, 0.35s/word, and font scaling", () => {
    expect(expectedReadMs(2)).toBe(1500);
    expect(expectedReadMs(10)).toBe(3500);
    expect(expectedReadMs(10, 35)).toBeGreaterThan(3500);
    expect(expectedReadMs(200)).toBe(15_000);
  });

  it("rejects fast scrolling past ayat", () => {
    const tracker = createDwellTracker();
    tracker.enter(1, 6, 0); // threshold 2100 ms
    tracker.enter(2, 6, 200);
    tracker.leave(1, 500); // only 500 ms visible
    tracker.leave(2, 700); // only 500 ms visible
    expect(tracker.flush(3000)).toEqual([]);
    expect(tracker.furthest()).toBe(0);
  });

  it("counts an ayah once its dwell threshold is reached and tracks the furthest ayah", () => {
    const tracker = createDwellTracker();
    tracker.enter(1, 4, 0); // threshold 1500 ms
    expect(tracker.flush(1000)).toEqual([]);
    expect(tracker.flush(1500)).toEqual([1]);
    expect(tracker.furthest()).toBe(1);
    // Already counted: never emitted twice
    expect(tracker.flush(5000)).toEqual([]);
  });

  it("pauses accumulation while hidden/idle and resumes cleanly", () => {
    const tracker = createDwellTracker();
    tracker.enter(3, 4, 0); // threshold 1500 ms
    tracker.pause(1000); // 1000 ms banked
    expect(tracker.flush(10_000)).toEqual([]); // still paused
    tracker.resume(10_000);
    expect(tracker.flush(10_400)).toEqual([]); // 1400 ms total
    expect(tracker.flush(10_500)).toEqual([3]); // 1500 ms total
  });

  it("counts audio completion and explicit mark-up-to immediately", () => {
    const tracker = createDwellTracker();
    expect(tracker.markAudioCompleted(5)).toEqual([5]);
    expect(tracker.furthest()).toBe(5);
    expect(tracker.markUpTo(3)).toEqual([1, 2, 3]);
    expect(tracker.furthest()).toBe(5); // furthest stays 5
  });
});
