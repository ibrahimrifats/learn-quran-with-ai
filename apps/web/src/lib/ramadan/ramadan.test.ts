import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { EMPTY_ACTIVITY, type ActivityLog } from "@/lib/activity/activity-log";
import type { MushafPagesFile } from "@/types/mushaf";

import { addDays, daysBetween, startOfLocalDay } from "./dates";
import { countPages, firstUnreadPage, mergeRanges } from "./page-ranges";
import {
  adjustSessionPages,
  dailyTarget,
  mushafPage,
  planSnapshot,
  resolveSessionPages,
  SECONDS_PER_PAGE_ESTIMATE,
  secondsPerPageFromActivity,
  snapEnd,
  splitSessions,
  totalPlanPages,
} from "./plan-math";
import { catchUpOptions, finishesAfterRamadan, lastTenOptions, needsCatchUp } from "./plan-options";
import type { RamadanPlan, ReadingEvent } from "./plan-types";

const mushaf = JSON.parse(readFileSync(path.resolve(__dirname, "../../../public/quran/mushaf/madani-604.json"), "utf8")) as MushafPagesFile;

const plan = (changes: Partial<RamadanPlan> = {}): RamadanPlan => ({
  v: 1,
  id: "p1",
  year: 1448,
  khatms: 1,
  unit: "pages",
  mushafEdition: "madani-604",
  startDate: "2027-02-08",
  days: 30,
  sessions: [],
  finishDay: 30,
  fixedDaily: null,
  skippedPages: 0,
  extraToday: null,
  createdAt: 0,
  updatedAt: 0,
  ...changes,
});

/** A reading of plan pages `from`–`to` at noon of Ramadan day `day`. */
const read = (day: number, from: number, to: number, id = `${day}-${from}`): ReadingEvent => ({
  id,
  planId: "p1",
  fromPage: from,
  toPage: to,
  source: "reader",
  at: startOfLocalDay(addDays("2027-02-08", day - 1)) + 12 * 3_600_000,
});

describe("mushaf page data", () => {
  it("has 604 pages, every ayah, and the standard juz starts", () => {
    expect(mushaf.pageCount).toBe(604);
    expect(mushaf.ayahPages.flat()).toHaveLength(6236);
    expect(mushaf.juzStartPages.slice(0, 3)).toEqual([1, 22, 42]);
    expect(mushaf.pageStarts[603]).toEqual([112, 1]);
  });
});

describe("page ranges", () => {
  it("counts the same pages once, however often or wherever they were read", () => {
    expect(countPages([[1, 10], [5, 12], [1, 10], [13, 13]])).toBe(13);
    expect(mergeRanges([[20, 25], [1, 4], [5, 9]])).toEqual([[1, 9], [20, 25]]);
    expect(firstUnreadPage([[1, 9], [20, 25]], 604)).toBe(10);
  });
});

describe("plan maths", () => {
  it("counts plan pages across khatms", () => {
    expect(totalPlanPages(plan({ khatms: 2 }), 604)).toBe(1208);
    expect(mushafPage(609, 604)).toBe(5);
  });

  it("spreads what is left over the days left, never more than what is left", () => {
    expect(dailyTarget(plan(), 604, 1, "2027-02-08")).toBe(21); // ceil(604 / 30)
    expect(dailyTarget(plan(), 10, 30, "2027-03-09")).toBe(10);
    expect(dailyTarget(plan({ fixedDaily: 15 }), 604, 1, "2027-02-08")).toBe(15);
    expect(dailyTarget(plan({ extraToday: { date: "2027-02-08", pages: 5 } }), 604, 1, "2027-02-08")).toBe(26);
  });

  it("splits sessions into whole pages that always add up", () => {
    expect(splitSessions(21, 5)).toEqual([5, 4, 4, 4, 4]);
    expect(splitSessions(40, 3).reduce((a, b) => a + b)).toBe(40);
  });

  it("rebalances edited sessions so totals always equal the daily target", () => {
    const edited = adjustSessionPages([7, 7, 7], 0, 11, 21);
    expect(edited.reduce((a, b) => a + b)).toBe(21);
    expect(edited[0]).toBe(11);
    expect(edited.every((n) => n >= 0)).toBe(true);

    // Custom weights scale proportionally when the daily target changes the next morning.
    const scaled = resolveSessionPages(30, [{ pages: 10 }, { pages: 5 }, { pages: 5 }]);
    expect(scaled.reduce((a, b) => a + b)).toBe(30);
    expect(scaled).toEqual([16, 7, 7]);
  });

  it("uses reader's median pace from activity log once enough reading exists", () => {
    expect(secondsPerPageFromActivity(EMPTY_ACTIVITY)).toEqual({
      secondsPerPage: SECONDS_PER_PAGE_ESTIMATE,
      isEstimate: true,
    });

    // 10.32 ayat/page: 20 ayat ≈ 1.937 pages.
    const log: ActivityLog = {
      ...EMPTY_ACTIVITY,
      days: {
        "2027-01-01": { readSec: 180, practiceSec: 0, ayat: 20 }, // ~93 s/page
        "2027-01-02": { readSec: 200, practiceSec: 0, ayat: 20 }, // ~103 s/page
        "2027-01-03": { readSec: 400, practiceSec: 0, ayat: 20 }, // ~206 s/page
      },
    };
    const measured = secondsPerPageFromActivity(log);
    expect(measured.isEstimate).toBe(false);
    expect(measured.secondsPerPage).toBe(103);
  });

  it("ends a day on a juz or hizb end when one is within 2 pages", () => {
    const ends = new Set([21]);
    expect(snapEnd(20, 1, 604, ends)).toBe(21);
    expect(snapEnd(17, 1, 604, ends)).toBe(17);
  });
});

describe("planSnapshot", () => {
  it("before Ramadan: 30 upcoming days that cover the whole khatm", () => {
    const snapshot = planSnapshot(plan(), [], mushaf, "2027-01-20");
    expect(snapshot.days).toHaveLength(30);
    expect(snapshot.days.every((day) => day.status === "upcoming")).toBe(true);
    expect(snapshot.days[0].fromPage).toBe(1);
    expect(snapshot.days.at(-1)?.toPage).toBe(604);
    expect(snapshot.finishDate).toBe(addDays("2027-02-08", 29));
  });

  it("a missed day quietly raises later days instead of piling up", () => {
    const onTrack = planSnapshot(plan(), [read(1, 1, 21)], mushaf, "2027-02-09");
    const missed = planSnapshot(plan(), [], mushaf, "2027-02-09");
    expect(missed.days[0].status).toBe("missed");
    expect(missed.today!.target).toBeGreaterThan(onTrack.today!.target);
    expect(missed.today!.target).toBeLessThanOrEqual(Math.ceil(604 / 29) + 2);
  });

  it("never double-counts pages read twice or on two devices", () => {
    const snapshot = planSnapshot(plan(), [read(1, 1, 21, "a"), read(1, 1, 21, "b"), read(1, 10, 15, "c")], mushaf, "2027-02-08");
    expect(snapshot.read).toBe(21);
    expect(snapshot.today?.status).toBe("done");
  });

  it("handles a 29-day month", () => {
    const snapshot = planSnapshot(plan({ days: 29, finishDay: 29 }), [], mushaf, "2027-02-01");
    expect(snapshot.days).toHaveLength(29);
    expect(snapshot.days.at(-1)?.toPage).toBe(604);
  });

  it("marks a day done against its snapped target and stays fast years later", () => {
    // Day 1 with 1 khatm over 30 days has raw target 21, snapped to 21 (juz 1 end);
    // with fixedDaily 20, raw target 20 snaps up to 21 — reading 20 is still partial, 21 is done.
    const partial = planSnapshot(plan({ fixedDaily: 20 }), [read(1, 1, 20)], mushaf, "2027-02-08");
    expect(partial.today?.target).toBe(21);
    expect(partial.today?.status).toBe("today");

    const done = planSnapshot(plan({ fixedDaily: 20 }), [read(1, 1, 21)], mushaf, "2027-02-08");
    expect(done.today?.status).toBe("done");

    // Stale plan years later must not loop over thousands of past days.
    const stale = planSnapshot(plan(), [read(1, 1, 21)], mushaf, "2035-01-01");
    expect(stale.days).toHaveLength(30);
    expect(stale.today).toBeNull();
  });

  it("supports custom plan lengths (10, 20, 25, 30, 90 days)", () => {
    for (const days of [10, 20, 25, 30, 90]) {
      const snapshot = planSnapshot(plan({ days, finishDay: days }), [], mushaf, "2027-01-01");
      expect(snapshot.days).toHaveLength(days);
      expect(snapshot.days.at(-1)?.toPage).toBe(604);
      expect(snapshot.finishDate).toBe(addDays("2027-02-08", days - 1));
    }
  });

  it("marks skipped dates and weekdays as rest days and spreads pages over reading days", () => {
    // Skip Fridays (weekday 5) and 2027-02-09 (day 2).
    const p = plan({ days: 10, finishDay: 10, skipDates: ["2027-02-09"], skipWeekdays: [5] });
    const snapshot = planSnapshot(p, [], mushaf, "2027-01-20");
    expect(snapshot.days).toHaveLength(10);
    const day2 = snapshot.days[1];
    expect(day2.date).toBe("2027-02-09");
    expect(day2.status).toBe("rest");
    expect(day2.target).toBe(0);
    // All 604 pages still complete on the non-rest days.
    const lastReadingDay = [...snapshot.days].reverse().find((d) => d.status !== "rest");
    expect(lastReadingDay?.toPage).toBe(604);
    // Rest day never triggers catch-up the next morning.
    const nextMorning = planSnapshot(p, [], mushaf, "2027-02-10");
    expect(needsCatchUp(nextMorning, p, "2027-02-10", null)).toBe(false);
  });

  it("counts previous reading once and projects remaining pages from there", () => {
    const prev: ReadingEvent = { id: "prev-1", planId: "p1", fromPage: 1, toPage: 100, source: "previous", at: 0 };
    const snapshot = planSnapshot(plan({ days: 20, finishDay: 20 }), [prev], mushaf, "2027-01-20");
    expect(snapshot.read).toBe(100);
    expect(snapshot.days[0].fromPage).toBe(101);
    expect(snapshot.days.at(-1)?.toPage).toBe(604);
  });
});

describe("support, never shame", () => {
  it("offers catch-up once a day after a day under half read", () => {
    const events = [read(1, 1, 5)];
    const snapshot = planSnapshot(plan(), events, mushaf, "2027-02-09");
    expect(needsCatchUp(snapshot, plan(), "2027-02-09", null)).toBe(true);
    expect(needsCatchUp(snapshot, plan(), "2027-02-09", "2027-02-09")).toBe(false);
  });

  it("each catch-up option shows its own numbers", () => {
    const [spread, session, move, skip] = catchUpOptions(plan(), [], mushaf, "2027-02-09");
    expect(session.snapshot.today!.target).toBeGreaterThan(spread.snapshot.today!.target);
    expect(skip.snapshot.total).toBeLessThan(604);
    expect(move.plan.fixedDaily).toBe(21);
    expect(finishesAfterRamadan(move.plan, move.snapshot.finishDate)).toBe(true);
  });

  it("finishing by the 27th night needs more pages a day", () => {
    const today = addDays("2027-02-08", 20);
    const events = [read(1, 1, 400)];
    const [keep, by27] = lastTenOptions(plan(), events, mushaf, today);
    expect(by27.snapshot.today!.target).toBeGreaterThan(keep.snapshot.today!.target);
  });
});

it("date helpers are daylight-saving safe", () => {
  expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
  expect(addDays("2027-02-08", 29)).toBe("2027-03-09");
});

describe("Home Ramadan card", () => {
  it("counts down to the first day and stays hidden for 24 hours after closing", async () => {
    const { daysUntilRamadan, isRamadanSeason, isSnoozed } = await import("./ramadan-calendar");
    expect(daysUntilRamadan("2026-12-08")).toBe(62);
    expect(isRamadanSeason("2026-12-08")).toBe(true);
    expect(isRamadanSeason("2027-03-10")).toBe(false);
    const closedAt = 1_000_000;
    expect(isSnoozed(closedAt, closedAt + 23 * 3_600_000)).toBe(true);
    expect(isSnoozed(closedAt, closedAt + 24 * 3_600_000)).toBe(false);
    expect(isSnoozed(null, closedAt)).toBe(false);
  });
});
