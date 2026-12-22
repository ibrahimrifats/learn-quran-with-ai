import { describe, expect, it } from "vitest";

import { EMPTY_ACTIVITY, type ActivityLog } from "@/lib/activity/activity-log";
import type { RemoteDashboard } from "@/types/account";

import {
  buildSyncDays,
  mergeRemoteIntoLog,
  MIN_PUSH_GAP_MS,
  PUSH_INTERVAL_MS,
  shouldPush,
  syncFingerprint,
} from "./reading-sync";

const TODAY = "2026-12-11";

const log = (patch: Partial<ActivityLog>): ActivityLog => ({ ...EMPTY_ACTIVITY, ...patch });

const remote = (patch: Partial<RemoteDashboard>): RemoteDashboard => ({
  days: [],
  totals: { readSec: 0, practiceSec: 0, rewardedAyat: 0 },
  goalMin: 10,
  points: { own: 0, invites: 0, total: 0 },
  invite: { code: null, clicks: 0, installs: 0, joined: 0, friendsAyat: 0, networkJoined: 0, networkAyat: 0 },
  ...patch,
});

describe("buildSyncDays", () => {
  it("sends the last 3 days, oldest first, with ayah ids only for the day they are known", () => {
    const days = buildSyncDays(
      log({
        days: {
          "2026-12-07": { readSec: 50, practiceSec: 0, ayat: 1 },
          "2026-12-09": { readSec: 60.4, practiceSec: 10, ayat: 2 },
          "2026-12-11": { readSec: 120, practiceSec: 0, ayat: 3 },
        },
        ayatDay: TODAY,
        ayatSeen: ["1:1", "2:255", "2:255", "9:999"],
      }),
      TODAY,
    );

    expect(days).toEqual([
      { day: "2026-12-09", readSec: 60, practiceSec: 10, ayatCount: 2 },
      { day: "2026-12-11", readSec: 120, practiceSec: 0, ayatCount: 3, ayah: [0, 261] },
    ]);
  });

  it("sends nothing for an empty log", () => {
    expect(buildSyncDays(EMPTY_ACTIVITY, TODAY)).toEqual([]);
  });
});

describe("shouldPush", () => {
  const state = { userId: "u1", lastPushAt: 1_000_000, lastFingerprint: "a" };

  it("never pushes an unchanged state", () => {
    expect(shouldPush(state, "u1", "a", state.lastPushAt + PUSH_INTERVAL_MS * 10, true)).toBe(false);
  });

  it("waits 5 minutes while reading, 30 s when leaving the page", () => {
    expect(shouldPush(state, "u1", "b", state.lastPushAt + PUSH_INTERVAL_MS - 1, false)).toBe(false);
    expect(shouldPush(state, "u1", "b", state.lastPushAt + PUSH_INTERVAL_MS, false)).toBe(true);
    expect(shouldPush(state, "u1", "b", state.lastPushAt + MIN_PUSH_GAP_MS, true)).toBe(true);
  });

  it("pushes at once for another account", () => {
    expect(shouldPush(state, "u2", "a", state.lastPushAt, false)).toBe(true);
  });

  it("fingerprints include the goal", () => {
    expect(syncFingerprint([], 10)).not.toBe(syncFingerprint([], 15));
  });
});

describe("mergeRemoteIntoLog", () => {
  it("restores a new device: days, totals and goal", () => {
    const merged = mergeRemoteIntoLog(
      EMPTY_ACTIVITY,
      remote({
        days: [{ day: "2026-12-10", readSec: 300, practiceSec: 60, ayat: 7 }],
        totals: { readSec: 5000, practiceSec: 400, rewardedAyat: 90 },
        goalMin: 15,
      }),
      TODAY,
    );
    expect(merged.days["2026-12-10"]).toEqual({ readSec: 300, practiceSec: 60, ayat: 7 });
    expect(merged.totalSec).toBe(5400);
    expect(merged.goalMin).toBe(15);
  });

  it("never shrinks local numbers and keeps a local goal", () => {
    const local = log({ goalMin: 30, totalSec: 9000, days: { "2026-12-10": { readSec: 500, practiceSec: 0, ayat: 2 } } });
    const merged = mergeRemoteIntoLog(
      local,
      remote({ days: [{ day: "2026-12-10", readSec: 100, practiceSec: 50, ayat: 9 }], goalMin: 5 }),
      TODAY,
    );
    expect(merged.days["2026-12-10"]).toEqual({ readSec: 500, practiceSec: 50, ayat: 9 });
    expect(merged.totalSec).toBe(9000);
    expect(merged.goalMin).toBe(30);
  });

  it("returns the same object when nothing changes, and skips days out of range", () => {
    const local = log({ totalSec: 100, days: { "2026-12-10": { readSec: 100, practiceSec: 0, ayat: 1 } } });
    const merged = mergeRemoteIntoLog(
      local,
      remote({
        days: [
          { day: "2026-12-10", readSec: 50, practiceSec: 0, ayat: 1 },
          { day: "2024-01-01", readSec: 50, practiceSec: 0, ayat: 1 },
          { day: "2026-12-20", readSec: 50, practiceSec: 0, ayat: 1 },
        ],
      }),
      TODAY,
    );
    expect(merged).toBe(local);
  });
});
