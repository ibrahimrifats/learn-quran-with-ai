import { describe, expect, it } from "vitest";

import {
  addAyat,
  addTime,
  clearHistory,
  EMPTY_ACTIVITY,
  KEEP_DAYS,
  MAX_RECENT,
  parseActivity,
  setGoal,
  type TimeInput,
} from "./activity-log";
import { shiftDay } from "./activity-stats";

const tick = (input: Partial<TimeInput> = {}): TimeInput => ({
  day: "2026-12-06",
  surah: 18,
  kind: "read",
  sec: 15,
  at: Date.parse("2026-12-06T10:00:00Z"),
  ...input,
});

describe("addTime", () => {
  it("adds reading and practice time to the right day and to the lifetime total", () => {
    let log = addTime(EMPTY_ACTIVITY, tick());
    log = addTime(log, tick({ kind: "ai", sec: 30 }));

    expect(log.days["2026-12-06"]).toEqual({ readSec: 15, practiceSec: 30, ayat: 0 });
    expect(log.totalSec).toBe(45);
  });

  it("ignores zero or negative time", () => {
    expect(addTime(EMPTY_ACTIVITY, tick({ sec: 0 }))).toBe(EMPTY_ACTIVITY);
  });

  it("joins time on the same surah and tab into one recent entry", () => {
    let log = addTime(EMPTY_ACTIVITY, tick());
    log = addTime(log, tick({ at: tick().at + 15_000 }));

    expect(log.recent).toHaveLength(1);
    expect(log.recent[0]?.sec).toBe(30);
  });

  it("starts a new entry for another surah, another tab, or after a long gap", () => {
    const start = tick().at;
    let log = addTime(EMPTY_ACTIVITY, tick());
    log = addTime(log, tick({ surah: 36, at: start + 1000 }));
    log = addTime(log, tick({ surah: 36, kind: "memorize", at: start + 2000 }));
    log = addTime(log, tick({ surah: 36, kind: "memorize", at: start + 2000 + 31 * 60_000 }));

    expect(log.recent.map((entry) => [entry.surah, entry.kind])).toEqual([
      [36, "memorize"],
      [36, "memorize"],
      [36, "read"],
      [18, "read"],
    ]);
  });

  it("keeps only the latest recent entries", () => {
    let log = EMPTY_ACTIVITY;
    for (let surah = 1; surah <= MAX_RECENT + 5; surah++) log = addTime(log, tick({ surah }));

    expect(log.recent).toHaveLength(MAX_RECENT);
    expect(log.recent[0]?.surah).toBe(MAX_RECENT + 5);
  });

  it("drops days older than KEEP_DAYS when a new day starts", () => {
    const old = "2025-01-01";
    let log = addTime(EMPTY_ACTIVITY, tick({ day: old }));
    log = addTime(log, tick({ day: shiftDay(old, KEEP_DAYS - 1) }));
    expect(Object.keys(log.days)).toHaveLength(2);

    log = addTime(log, tick({ day: shiftDay(old, KEEP_DAYS) }));
    expect(log.days[old]).toBeUndefined();
    expect(log.totalSec).toBe(45);
  });
});

describe("addAyat", () => {
  it("counts each ayah once a day", () => {
    let log = addAyat(EMPTY_ACTIVITY, "2026-12-06", 2, [255, 256]);
    log = addAyat(log, "2026-12-06", 2, [256, 257]);

    expect(log.days["2026-12-06"]?.ayat).toBe(3);
  });

  it("returns the same log when nothing is new, so no write is needed", () => {
    const log = addAyat(EMPTY_ACTIVITY, "2026-12-06", 1, [1]);
    expect(addAyat(log, "2026-12-06", 1, [1])).toBe(log);
  });

  it("starts a fresh list on a new day", () => {
    let log = addAyat(EMPTY_ACTIVITY, "2026-12-06", 1, [1, 2]);
    log = addAyat(log, "2026-12-07", 1, [1]);

    expect(log.days["2026-12-07"]?.ayat).toBe(1);
    expect(log.ayatSeen).toEqual(["1:1"]);
  });
});

describe("goal and clearing", () => {
  it("accepts only the offered goals", () => {
    expect(setGoal(EMPTY_ACTIVITY, 15).goalMin).toBe(15);
    expect(setGoal(EMPTY_ACTIVITY, 7)).toBe(EMPTY_ACTIVITY);
  });

  it("clears the history but keeps the goal", () => {
    const log = clearHistory(addTime(setGoal(EMPTY_ACTIVITY, 30), tick()));
    expect(log).toEqual({ ...EMPTY_ACTIVITY, goalMin: 30 });
  });
});

describe("parseActivity", () => {
  it("round-trips a log through JSON", () => {
    const log = addAyat(addTime(EMPTY_ACTIVITY, tick()), "2026-12-06", 18, [1]);
    expect(parseActivity(JSON.parse(JSON.stringify(log)))).toEqual(log);
  });

  it("rejects data that isn't a log", () => {
    expect(parseActivity(null)).toBeNull();
    expect(parseActivity("x")).toBeNull();
    expect(parseActivity({ v: 2, days: {} })).toBeNull();
  });

  it("keeps the valid parts of a damaged log", () => {
    const parsed = parseActivity({
      v: 1,
      goalMin: 999,
      totalSec: -5,
      days: { "2026-12-06": { readSec: 60, practiceSec: 0, ayat: 2 }, nonsense: {}, "2026-12-05": { readSec: "a" } },
      recent: [{ surah: 1, kind: "read", sec: 60, day: "2026-12-06", at: 1 }, { surah: 1, kind: "dance" }],
    });

    expect(parsed?.goalMin).toBe(10);
    expect(parsed?.totalSec).toBe(0);
    expect(Object.keys(parsed?.days ?? {})).toEqual(["2026-12-06"]);
    expect(parsed?.recent).toHaveLength(1);
  });
});
