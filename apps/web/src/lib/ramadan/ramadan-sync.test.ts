import { describe, expect, it } from "vitest";

import type { RamadanPlan, ReadingEvent } from "./plan-types";
import {
  compactSyncPayload,
  mergeRemoteAndLocal,
  planSyncHash,
  shouldPushSync,
  type RamadanPlanRow,
} from "./ramadan-sync";

const basePlan = (overrides: Partial<RamadanPlan> = {}): RamadanPlan => ({
  v: 1,
  id: "plan-1",
  year: 1448,
  khatms: 1,
  unit: "pages",
  mushafEdition: "madani-604",
  startDate: "2027-02-08",
  days: 30,
  sessions: [{ prayer: "fajr", time: null, pages: 21 }],
  skipDates: [],
  skipWeekdays: [],
  finishDay: 30,
  fixedDaily: null,
  skippedPages: 0,
  extraToday: null,
  createdAt: 1000,
  updatedAt: 2000,
  ...overrides,
});

const event = (fromPage: number, toPage: number, id = `${fromPage}-${toPage}`): ReadingEvent => ({
  id,
  planId: "plan-1",
  fromPage,
  toPage,
  source: "reader",
  at: 2000,
});

describe("ramadan daily sync policy", () => {
  it("compacts overlapping reading events into minimal merged ranges", () => {
    const payload = compactSyncPayload("u1", basePlan(), [event(1, 10), event(5, 18), event(19, 25)]);
    expect(payload.completed_ranges).toEqual([[1, 25]]);
    expect(payload.pages_read).toBe(25);
  });

  it("syncs at most once per day, skips unchanged or offline, and syncs 10 days later when history changes", () => {
    const hash1 = planSyncHash(compactSyncPayload("u1", basePlan(), [event(1, 20)]));
    const hash2 = planSyncHash(compactSyncPayload("u1", basePlan(), [event(1, 45)]));

    // First time online → push
    expect(shouldPushSync({ lastSyncedDay: null, lastSyncedHash: null, hasPulled: true }, "2027-02-08", hash1, true)).toBe(true);
    // Offline → never push
    expect(shouldPushSync({ lastSyncedDay: null, lastSyncedHash: null, hasPulled: true }, "2027-02-08", hash1, false)).toBe(false);
    // Same day even with new progress → wait until tomorrow (once per day)
    expect(shouldPushSync({ lastSyncedDay: "2027-02-08", lastSyncedHash: hash1, hasPulled: true }, "2027-02-08", hash2, true)).toBe(false);
    // 10 days later with NO changes → skip redundant write
    expect(shouldPushSync({ lastSyncedDay: "2027-02-08", lastSyncedHash: hash1, hasPulled: true }, "2027-02-18", hash1, true)).toBe(false);
    // 10 days later WITH new history → push once
    expect(shouldPushSync({ lastSyncedDay: "2027-02-08", lastSyncedHash: hash1, hasPulled: true }, "2027-02-18", hash2, true)).toBe(true);
  });

  it("restores remote plan on a fresh device (iOS/Android/web login) and merges ranges by union", () => {
    const remote: RamadanPlanRow = {
      ...compactSyncPayload("u1", basePlan({ updatedAt: 5000 }), [event(1, 40)]),
    };

    // Fresh device with no local plan restores remote plan and ranges.
    const fresh = mergeRemoteAndLocal(null, [], remote);
    expect(fresh.plan.id).toBe("plan-1");
    expect(fresh.events).toHaveLength(1);
    expect([fresh.events[0].fromPage, fresh.events[0].toPage]).toEqual([1, 40]);

    // Existing device with overlapping + newer local pages unions ranges without double-counting.
    const combined = mergeRemoteAndLocal(basePlan({ updatedAt: 3000 }), [event(20, 60)], remote);
    expect(combined.plan.updatedAt).toBe(5000); // newer remote settings win
    expect(combined.events.map((e) => [e.fromPage, e.toPage])).toEqual([[1, 60]]);
  });
});
