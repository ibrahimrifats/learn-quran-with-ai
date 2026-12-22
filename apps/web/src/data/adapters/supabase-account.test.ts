import { describe, expect, it, vi } from "vitest";

import { SupabaseAccount, type RpcClient } from "./supabase-account";

function fakeClient(data: unknown, error: { message: string } | null = null) {
  const rpc = vi.fn(async () => ({ data, error }));
  return { client: { rpc } satisfies RpcClient, rpc };
}

const dashboard = {
  days: [{ day: "2026-12-11", readSec: 60, practiceSec: 0, ayat: 3 }],
  totals: { readSec: 60, practiceSec: 0, rewardedAyat: 3 },
  goalMin: 10,
  points: { own: 30, invites: 100, total: 130 },
  invite: { code: "abcd2345", clicks: 4, installs: 1, joined: 1, friendsAyat: 0, networkJoined: 1, networkAyat: 0 },
};

describe("SupabaseAccount", () => {
  it("calls sync_reading with the RPC's argument names", async () => {
    const { client, rpc } = fakeClient({ status: "ok", newlyRewarded: 2 });
    const account = new SupabaseAccount(async () => client);
    const days = [{ day: "2026-12-11", readSec: 60, practiceSec: 0, ayatCount: 2, ayah: [0, 1] }];

    await expect(account.syncReading(days, 15)).resolves.toEqual({ status: "ok", newlyRewarded: 2 });
    expect(rpc).toHaveBeenCalledWith("sync_reading", { p_days: days, p_goal_min: 15 });
  });

  it("validates the dashboard", async () => {
    const account = new SupabaseAccount(async () => fakeClient(dashboard).client);
    await expect(account.dashboard()).resolves.toEqual(dashboard);

    const broken = new SupabaseAccount(async () => fakeClient({ ...dashboard, points: { own: "30" } }).client);
    await expect(broken.dashboard()).rejects.toThrow();
  });

  it("returns claim statuses and invite info", async () => {
    await expect(new SupabaseAccount(async () => fakeClient({ status: "too_late" }).client).claim("abcd2345", "ios")).resolves.toBe(
      "too_late",
    );
    await expect(new SupabaseAccount(async () => fakeClient({ valid: false }).client).info("zzzzzzzz")).resolves.toEqual({
      valid: false,
      inviterFirstName: null,
    });
  });

  it("turns server errors and a missing client into errors", async () => {
    await expect(new SupabaseAccount(async () => fakeClient(null, { message: "not signed in" }).client).myCode()).rejects.toThrow(
      /get_or_create_invite_code failed: not signed in/,
    );
    await expect(new SupabaseAccount(async () => null).dashboard()).rejects.toThrow(/not configured/);
  });
});
