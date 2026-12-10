import { describe, expect, it } from "vitest";

import { cachesToClear, earliestDay, shouldForceRefresh } from "./force-refresh-policy";

const base = { today: "2026-12-10", isDone: false, isOnline: true };

describe("shouldForceRefresh", () => {
  it("asks readers first seen on or before 8 December", () => {
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-12-05" })).toBe(true);
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-12-08" })).toBe(true);
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-11-20" })).toBe(true);
  });

  it("never asks new readers", () => {
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-12-09" })).toBe(false);
    expect(shouldForceRefresh({ ...base, firstSeenDay: null })).toBe(false);
  });

  it("asks only once, only online, and not after it expires", () => {
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-12-06", isDone: true })).toBe(false);
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-12-06", isOnline: false })).toBe(false);
    expect(shouldForceRefresh({ ...base, firstSeenDay: "2026-12-06", today: "2026-12-17" })).toBe(false);
  });
});

describe("earliestDay", () => {
  it("picks the earliest valid day", () => {
    expect(earliestDay(["2026-12-09", null, "2026-12-06", "bad", undefined])).toBe("2026-12-06");
    expect(earliestDay([])).toBeNull();
  });
});

describe("cachesToClear", () => {
  it("keeps the data and settings caches", () => {
    expect(cachesToClear(["noor-abc-pages", "noor-abc-assets", "noor-data-v1", "noor-prefs-v1"], ["noor-data-v1", "noor-prefs-v1"])).toEqual([
      "noor-abc-pages",
      "noor-abc-assets",
    ]);
  });
});
