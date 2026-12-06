import { describe, expect, it } from "vitest";

import { addTime, EMPTY_ACTIVITY, type ActivityLog } from "./activity-log";
import { activityLevel, currentStreak, lastDays, longestStreak, monthSeconds, shiftDay } from "./activity-stats";

const withMinutes = (entries: Record<string, number>): ActivityLog =>
  Object.entries(entries).reduce(
    (log, [day, minutes]) => addTime(log, { day, surah: 1, kind: "read", sec: minutes * 60, at: 0 }),
    EMPTY_ACTIVITY,
  );

describe("shiftDay", () => {
  it("crosses months, years and leap days", () => {
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("never skips a day around a DST change", () => {
    expect(shiftDay("2026-03-29", 1)).toBe("2026-03-30");
    expect(shiftDay("2026-10-25", -1)).toBe("2026-10-24");
  });
});

describe("streaks", () => {
  it("counts days in a row ending today", () => {
    const log = withMinutes({ "2026-12-04": 5, "2026-12-05": 5, "2026-12-06": 5 });
    expect(currentStreak(log, "2026-12-06")).toBe(3);
  });

  it("keeps yesterday's streak alive until today ends", () => {
    const log = withMinutes({ "2026-12-04": 5, "2026-12-05": 5 });
    expect(currentStreak(log, "2026-12-06")).toBe(2);
  });

  it("is broken by a missed day", () => {
    const log = withMinutes({ "2026-12-03": 5, "2026-12-05": 5 });
    expect(currentStreak(log, "2026-12-07")).toBe(0);
  });

  it("needs at least a minute for a day to count", () => {
    const log = addTime(EMPTY_ACTIVITY, { day: "2026-12-06", surah: 1, kind: "read", sec: 45, at: 0 });
    expect(currentStreak(log, "2026-12-06")).toBe(0);
  });

  it("finds the longest run anywhere in the history", () => {
    const log = withMinutes({
      "2026-11-01": 5,
      "2026-11-02": 5,
      "2026-11-03": 5,
      "2026-11-04": 5,
      "2026-12-05": 5,
      "2026-12-06": 5,
    });
    expect(longestStreak(log)).toBe(4);
    expect(longestStreak(EMPTY_ACTIVITY)).toBe(0);
  });
});

describe("totals", () => {
  it("lists the last days oldest first, with zeros for empty days", () => {
    const log = withMinutes({ "2026-12-06": 2 });
    expect(lastDays(log, "2026-12-06", 3)).toEqual([
      { day: "2026-12-04", sec: 0 },
      { day: "2026-12-05", sec: 0 },
      { day: "2026-12-06", sec: 120 },
    ]);
  });

  it("sums the current calendar month only", () => {
    const log = withMinutes({ "2026-11-30": 10, "2026-12-01": 3, "2026-12-06": 2 });
    expect(monthSeconds(log, "2026-12-06")).toBe(300);
  });
});

describe("activityLevel", () => {
  it("shades against the daily goal", () => {
    expect(activityLevel(30, 10)).toBe(0);
    expect(activityLevel(4 * 60, 10)).toBe(1);
    expect(activityLevel(9 * 60, 10)).toBe(2);
    expect(activityLevel(10 * 60, 10)).toBe(3);
    expect(activityLevel(20 * 60, 10)).toBe(4);
  });
});
