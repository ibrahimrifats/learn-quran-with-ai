import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, utcDay, type TestDb } from "./pglite-supabase";

const MIGRATION = "20261211000000_account_sync_and_referrals.sql";
const READER = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-000000000002";

interface Day {
  day: string;
  readSec?: number;
  practiceSec?: number;
  ayatCount?: number;
  ayah?: number[];
}

type Json = Record<string, unknown>;

let t: TestDb;

/** Calls sync_reading as the user, clearing the 20 s throttle first so tests can sync back to back. */
async function sync(userId: string, days: Day[], goalMin: number | null = null) {
  await t.admin(`update public.user_stats set last_sync_at = null where user_id = $1`, [userId]);
  const [row] = await t.as<{ r: Json }>(userId, `select public.sync_reading($1::jsonb, $2) as r`, [JSON.stringify(days), goalMin]);
  return row.r;
}

async function dashboard(userId: string) {
  const [row] = await t.as<{ r: Json }>(userId, `select public.get_dashboard() as r`);
  return row.r as {
    days: { day: string; readSec: number; practiceSec: number; ayat: number }[];
    totals: { readSec: number; practiceSec: number; rewardedAyat: number };
    goalMin: number;
    points: { own: number; invites: number; total: number };
  };
}

const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);

beforeAll(async () => {
  t = await createTestDb([MIGRATION]);
});

beforeEach(async () => {
  await t.reset();
  await t.addUser(READER, "Amina Rahman");
  await t.addUser(OTHER, "Yusuf");
});

describe("ayah_index", () => {
  it("matches the shared test vectors", async () => {
    const [row] = await t.admin<Json>(
      `select public.ayah_index(1,1) a, public.ayah_index(1,7) b, public.ayah_index(2,1) c,
              public.ayah_index(2,255) d, public.ayah_index(114,6) e, public.ayah_index(115,1) f`,
    );
    expect(row).toEqual({ a: 0, b: 6, c: 7, d: 261, e: 6235, f: null });
  });
});

describe("sync_reading", () => {
  it("stores a day and rewards each distinct ayah", async () => {
    const result = await sync(READER, [{ day: utcDay(), readSec: 600, ayatCount: 3, ayah: [0, 1, 2] }]);
    expect(result).toEqual({ status: "ok", newlyRewarded: 3 });

    const board = await dashboard(READER);
    expect(board.days).toEqual([{ day: utcDay(), readSec: 600, practiceSec: 0, ayat: 3 }]);
    expect(board.points).toEqual({ own: 30, invites: 0, total: 30 });
  });

  it("is idempotent: the same state sent 10 times counts once", async () => {
    const state = [{ day: utcDay(), readSec: 120, practiceSec: 60, ayatCount: 5, ayah: range(10, 5) }];
    for (let i = 0; i < 10; i++) await sync(READER, state);

    const board = await dashboard(READER);
    expect(board.totals).toEqual({ readSec: 120, practiceSec: 60, rewardedAyat: 5 });
    expect(board.points.own).toBe(50);
  });

  it("merges two devices by union and maximum", async () => {
    await sync(READER, [{ day: utcDay(), readSec: 300, ayah: [1, 2] }]);
    const second = await sync(READER, [{ day: utcDay(), readSec: 200, ayah: [2, 3] }]);

    expect(second.newlyRewarded).toBe(1);
    const board = await dashboard(READER);
    expect(board.days[0]).toMatchObject({ readSec: 300, ayat: 3 });
    expect(board.totals.rewardedAyat).toBe(3);
  });

  it("adds only the growth in seconds to lifetime totals", async () => {
    await sync(READER, [{ day: utcDay(), readSec: 300 }]);
    await sync(READER, [{ day: utcDay(), readSec: 450 }]);
    await sync(READER, [{ day: utcDay(), readSec: 100 }]);
    expect((await dashboard(READER)).totals.readSec).toBe(450);
  });

  it("rewards at most 1,000 ayat a day", async () => {
    const result = await sync(READER, [{ day: utcDay(), ayah: range(0, 1500) }]);
    expect(result.newlyRewarded).toBe(1000);
    expect((await dashboard(READER)).days[0].ayat).toBe(1500);

    const again = await sync(READER, [{ day: utcDay(), ayah: range(2000, 500) }]);
    expect(again.newlyRewarded).toBe(0);
  });

  it("ignores days outside the window, so old days cannot be backfilled", async () => {
    const result = await sync(READER, [
      { day: utcDay(-5), readSec: 900, ayah: [1, 2, 3] },
      { day: utcDay(2), readSec: 900, ayah: [4] },
    ]);
    expect(result.newlyRewarded).toBe(0);
    expect((await dashboard(READER)).days).toEqual([]);
  });

  it("accepts yesterday and tomorrow (time zones), and two days back (offline)", async () => {
    const result = await sync(READER, [
      { day: utcDay(-2), ayah: [1] },
      { day: utcDay(-1), ayah: [1] },
      { day: utcDay(1), ayah: [1] },
    ]);
    expect(result.newlyRewarded).toBe(3);
  });

  it("rejects bad input", async () => {
    await expect(sync(READER, [{ day: utcDay(), ayah: [6236] }])).rejects.toThrow(/out of range/);
    await expect(sync(READER, [{ day: utcDay(), ayah: [-1] }])).rejects.toThrow(/out of range/);
    await expect(sync(READER, [{ day: utcDay() }, { day: utcDay() }, { day: utcDay() }, { day: utcDay() }])).rejects.toThrow(
      /at most 3/,
    );
    await expect(sync(READER, [], 7)).rejects.toThrow(/invalid goal/);
  });

  it("clamps seconds to one day", async () => {
    await sync(READER, [{ day: utcDay(), readSec: 999_999 }]);
    expect((await dashboard(READER)).days[0].readSec).toBe(86_400);
  });

  it("throttles calls less than 20 s apart without writing", async () => {
    await sync(READER, [{ day: utcDay(), ayah: [1] }]);
    const [row] = await t.as<{ r: Json }>(READER, `select public.sync_reading($1::jsonb) as r`, [
      JSON.stringify([{ day: utcDay(), ayah: [2] }]),
    ]);
    expect(row.r).toEqual({ status: "throttled", newlyRewarded: 0 });
    expect((await dashboard(READER)).totals.rewardedAyat).toBe(1);
  });

  it("saves the daily goal", async () => {
    await sync(READER, [], 15);
    expect((await dashboard(READER)).goalMin).toBe(15);
  });

  it("clears ayah bitsets of days that can no longer be synced", async () => {
    await t.admin(
      `insert into public.reading_days (user_id, day, ayat, rewarded_ayat, ayat_bits)
       values ($1, $2::date, 1, 1, set_bit(B'0'::bit(6236), 0, 1))`,
      [READER, utcDay(-4)],
    );
    await sync(READER, [{ day: utcDay(), ayah: [1] }]);
    const [old] = await t.admin<{ bits: string | null }>(
      `select ayat_bits::text bits from public.reading_days where user_id = $1 and day = $2::date`,
      [READER, utcDay(-4)],
    );
    expect(old.bits).toBeNull();
  });

  it("needs a signed-in user", async () => {
    await expect(t.as(null, `select public.sync_reading('[]'::jsonb)`)).rejects.toThrow(/permission denied/);
  });
});

describe("row level security", () => {
  it("shows each reader only their own rows", async () => {
    await sync(READER, [{ day: utcDay(), ayah: [1] }]);
    expect(await t.as(OTHER, `select * from public.reading_days`)).toEqual([]);
    expect(await t.as(OTHER, `select * from public.user_stats`)).toEqual([]);
    expect(await t.as(READER, `select day from public.reading_days`)).toHaveLength(1);
  });

  it("does not let a reader write their stats directly", async () => {
    await sync(READER, []);
    await expect(t.as(READER, `update public.user_stats set rewarded_ayat_total = 999999`)).rejects.toThrow(/permission denied/);
    await expect(
      t.as(READER, `insert into public.reading_days (user_id, day, rewarded_ayat) values ($1, current_date, 1000)`, [READER]),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("user_onboarding", () => {
  const upsert = (userId: string, row: Json) =>
    t.as(
      userId,
      `insert into public.user_onboarding (user_id, goals, arabic_level, daily_minutes, client_updated_at)
       values ($1, $2::text[], $3, $4, $5)
       on conflict (user_id) do update set goals = excluded.goals, arabic_level = excluded.arabic_level,
         daily_minutes = excluded.daily_minutes, client_updated_at = excluded.client_updated_at`,
      [userId, row.goals, row.level, row.minutes, row.at],
    );

  it("keeps the newest answers across devices", async () => {
    await upsert(READER, { goals: ["daily"], level: "slow", minutes: 10, at: "2026-12-10T10:00:00Z" });
    await upsert(READER, { goals: ["recite"], level: "fluent", minutes: 15, at: "2026-12-10T09:00:00Z" });

    const [row] = await t.as<Json>(READER, `select goals, arabic_level, daily_minutes from public.user_onboarding`);
    expect(row).toEqual({ goals: ["daily"], arabic_level: "slow", daily_minutes: 10 });
  });

  it("rejects unknown goals and another user's row", async () => {
    await expect(upsert(READER, { goals: ["win"], level: null, minutes: null, at: "2026-12-10T10:00:00Z" })).rejects.toThrow(
      /check constraint/,
    );
    await expect(upsert(OTHER, { goals: [], level: null, minutes: null, at: "2026-12-10T10:00:00Z" }).then(() =>
      t.as(OTHER, `insert into public.user_onboarding (user_id, client_updated_at) values ($1, now())`, [READER]),
    )).rejects.toThrow(/row-level security/);
  });
});

describe("contract fixtures (data/contract/account)", () => {
  const fixture = (name: string) =>
    JSON.parse(readFileSync(fileURLToPath(new URL(`../../../../data/contract/account/${name}`, import.meta.url)), "utf8"));

  it("accepts the sync request the apps send", async () => {
    const request = fixture("sync-reading.request.json") as { p_days: Day[]; p_goal_min: number };
    // Fixture dates are examples: move them to "yesterday" and "today" so the day window accepts them.
    const days = request.p_days.map((day, i) => ({ ...day, day: utcDay(i - request.p_days.length + 1) }));
    expect(await sync(READER, days, request.p_goal_min)).toEqual(fixture("sync-reading.response.json"));
  });

  it("accepts the onboarding row the apps upsert", async () => {
    const row = fixture("onboarding.row.json") as Json;
    await t.as(
      READER,
      `insert into public.user_onboarding (user_id, goals, arabic_level, daily_minutes, ui_language, arabic_script, completed_at, client_updated_at)
       values ($1, $2::text[], $3, $4, $5, $6, $7, $8)`,
      [READER, row.goals, row.arabic_level, row.daily_minutes, row.ui_language, row.arabic_script, row.completed_at, row.client_updated_at],
    );
    expect(await t.as(READER, `select arabic_script from public.user_onboarding`)).toEqual([{ arabic_script: "indopak" }]);
  });
});
