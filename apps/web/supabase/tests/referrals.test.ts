import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, utcDay, type TestDb } from "./pglite-supabase";

const MIGRATIONS = [
  "20261211000000_account_sync_and_referrals.sql",
  "20261213000000_mobile_api.sql",
  "20261217000000_multilevel_invites.sql",
  "20261222000000_guest_referrals.sql",
];
const INVITER = "00000000-0000-4000-8000-0000000000a1";
const FRIEND = "00000000-0000-4000-8000-0000000000b1";
const FRIEND_2 = "00000000-0000-4000-8000-0000000000b2";
const OLD_USER = "00000000-0000-4000-8000-0000000000c1";

type Json = Record<string, unknown>;

let t: TestDb;

const call = async (userId: string | null, sql: string, params: unknown[] = []) =>
  (await t.as<{ r: Json }>(userId, `select ${sql} as r`, params))[0].r;

async function inviteCode(userId: string) {
  return (await call(userId, `public.get_or_create_invite_code()`)).code as string;
}

const claim = (userId: string, code: string, platform = "ios") => call(userId, `public.claim_invite($1, $2)`, [code, platform]);

async function sync(userId: string, ayah: number[]) {
  await t.admin(`update public.user_stats set last_sync_at = null where user_id = $1`, [userId]);
  return call(userId, `public.sync_reading($1::jsonb)`, [JSON.stringify([{ day: utcDay(), ayah }])]);
}

const dashboard = (userId: string) =>
  call(userId, `public.get_dashboard()`) as Promise<{
    points: { own: number; invites: number; total: number };
    invite: {
      code: string | null;
      clicks: number;
      installs: number;
      joined: number;
      friendsAyat: number;
      networkJoined: number;
      networkAyat: number;
    };
  }>;

beforeAll(async () => {
  t = await createTestDb(MIGRATIONS);
});

beforeEach(async () => {
  await t.reset();
  await t.addUser(INVITER, "Ibrahim Khalil", 30);
  await t.addUser(FRIEND, "Amina Rahman");
  await t.addUser(FRIEND_2, null, 3);
  await t.addUser(OLD_USER, "Old Reader", 10);
});

describe("invite codes", () => {
  it("gives each reader one permanent, readable code", async () => {
    const first = await inviteCode(INVITER);
    expect(first).toMatch(/^[a-hj-km-np-z2-9]{8}$/);
    expect(await inviteCode(INVITER)).toBe(first);
    expect(await inviteCode(FRIEND)).not.toBe(first);
  });

  it("tells the invite page whether a code is valid, with the inviter's first name", async () => {
    const code = await inviteCode(INVITER);
    expect(await call(null, `public.get_invite($1)`, [code.toUpperCase()])).toEqual({ valid: true, inviterFirstName: "Ibrahim" });
    expect(await call(null, `public.get_invite('zzzzzzzz')`)).toEqual({ valid: false });
  });
});

describe("claim_invite", () => {
  it("lets a new account join once and gives the inviter 100 points", async () => {
    const code = await inviteCode(INVITER);
    expect(await claim(FRIEND, code)).toEqual({ status: "claimed" });
    expect(await claim(FRIEND, code)).toEqual({ status: "already" });

    const board = await dashboard(INVITER);
    expect(board.invite.joined).toBe(1);
    expect(board.points).toEqual({ own: 0, invites: 100, total: 100 });
  });

  it("refuses own code, old accounts, bad codes and bad platforms", async () => {
    const code = await inviteCode(INVITER);
    expect(await claim(INVITER, code)).toEqual({ status: "own_code" });
    expect(await claim(OLD_USER, code)).toEqual({ status: "too_late" });
    expect(await claim(FRIEND, "nope")).toEqual({ status: "invalid" });
    expect(await claim(FRIEND, "zzzzzzzz")).toEqual({ status: "invalid" });
    await expect(claim(FRIEND, code, "windows")).rejects.toThrow(/invalid platform/);
    expect((await dashboard(INVITER)).invite.joined).toBe(0);
  });

  it("keeps the first inviter", async () => {
    const first = await inviteCode(INVITER);
    const second = await inviteCode(FRIEND_2);
    await claim(FRIEND, first);
    expect(await claim(FRIEND, second)).toEqual({ status: "already" });
  });
});

describe("points for invited friends' ayat", () => {
  it("gives reader and inviter 10 points per new ayah, only after joining", async () => {
    await sync(FRIEND, [0, 1]); // before joining: the inviter gets nothing for these
    await claim(FRIEND, await inviteCode(INVITER));
    await sync(FRIEND, [1, 2, 3, 4]); // 3 new

    expect((await dashboard(FRIEND)).points.own).toBe(50);
    const board = await dashboard(INVITER);
    expect(board.invite.friendsAyat).toBe(3);
    expect(board.points.invites).toBe(100 + 30);
  });

  it("lists friends by first name, newest first", async () => {
    const code = await inviteCode(INVITER);
    await claim(FRIEND_2, code);
    await t.admin(`update public.referrals set joined_at = now() - interval '1 hour' where referred_id = $1`, [FRIEND_2]);
    await claim(FRIEND, code);
    await sync(FRIEND, [5, 6]);

    const friends = (await t.as<{ r: Json[] }>(INVITER, `select public.get_invited_friends() as r`))[0].r;
    expect(friends.map((f) => [f.firstName, f.ayat, f.points])).toEqual([
      ["Amina", 2, 120],
      [null, 0, 100],
    ]);
  });

  it("removes a voided invite's points", async () => {
    await claim(FRIEND, await inviteCode(INVITER));
    await sync(FRIEND, [1, 2]);
    await t.admin(`update public.referrals set voided_at = now() where referred_id = $1`, [FRIEND]);
    await sync(FRIEND, [1, 2, 3]);

    expect((await dashboard(INVITER)).points.invites).toBe(0);
    expect((await dashboard(FRIEND)).points.own).toBe(30);
  });

  it("hides one inviter's friends from everyone else", async () => {
    await claim(FRIEND, await inviteCode(INVITER));
    expect((await t.as<{ r: Json[] }>(FRIEND_2, `select public.get_invited_friends() as r`))[0].r).toEqual([]);
    expect(await t.as(FRIEND_2, `select * from public.referrals`)).toEqual([]);
    expect(await t.as(FRIEND, `select referrer_id from public.referrals`)).toEqual([{ referrer_id: INVITER }]);
  });
});

describe("link funnel", () => {
  it("counts clicks and installs for guests, once per install id", async () => {
    const code = await inviteCode(INVITER);
    await t.as(null, `select public.record_invite_click($1, 'android')`, [code]);
    await t.as(null, `select public.record_invite_click($1, 'web')`, [code]);
    await t.as(null, `select public.record_invite_click($1, 'smart-tv')`, [code]);
    await t.as(null, `select public.record_invite_click('zzzzzzzz', 'web')`);

    const install = "00000000-0000-4000-8000-00000000f001";
    await t.as(null, `select public.record_invite_install($1, $2)`, [code, install]);
    await t.as(null, `select public.record_invite_install($1, $2)`, [code, install]);

    const board = await dashboard(INVITER);
    expect(board.invite).toMatchObject({ code, clicks: 3, installs: 1 });
    expect(board.points.total).toBe(0); // clicks and installs earn nothing
  });

  it("keeps the funnel tables closed to direct access", async () => {
    await expect(t.as(null, `select * from public.referral_link_daily`)).rejects.toThrow(/permission denied/);
    await expect(t.as(INVITER, `select * from public.referral_installs`)).rejects.toThrow(/permission denied/);
  });
});

describe("multi-level invites", () => {
  const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

  it("counts 3 direct + 9 level-2 people as 12 network people and 1,200 join points", async () => {
    const rootCode = await inviteCode(INVITER);
    let nextId = 100;
    for (let i = 0; i < 3; i++) {
      const child = uid(nextId++);
      await t.addUser(child, `Child ${i}`);
      expect(await claim(child, rootCode)).toEqual({ status: "claimed" });
      const childCode = await inviteCode(child);
      for (let j = 0; j < 3; j++) {
        const grand = uid(nextId++);
        await t.addUser(grand, `Grand ${i}-${j}`);
        expect(await claim(grand, childCode)).toEqual({ status: "claimed" });
      }
    }

    const board = await dashboard(INVITER);
    expect(board.invite.joined).toBe(3);
    expect(board.invite.networkJoined).toBe(12);
    expect(board.points.invites).toBe(1200);
  });

  it("gives all 3 people above points for a level-3 reader's ayat, and keeps direct friends separate", async () => {
    const l1 = uid(201);
    const l2 = uid(202);
    const l3 = uid(203);
    await t.addUser(l1, "Level One");
    await t.addUser(l2, "Level Two");
    await t.addUser(l3, "Level Three");

    await claim(l1, await inviteCode(INVITER));
    await claim(l2, await inviteCode(l1));
    await claim(l3, await inviteCode(l2));

    await sync(l3, [0, 1, 2, 3]);
    // Sending the same sync twice pays once.
    await sync(l3, [0, 1, 2, 3]);

    const rootBoard = await dashboard(INVITER);
    const l1Board = await dashboard(l1);
    const l2Board = await dashboard(l2);

    expect(rootBoard.invite.joined).toBe(1);
    expect(rootBoard.invite.friendsAyat).toBe(0);
    expect(rootBoard.invite.networkJoined).toBe(3);
    expect(rootBoard.invite.networkAyat).toBe(4);
    expect(rootBoard.points.invites).toBe(3 * 100 + 4 * 10);

    expect(l1Board.invite.networkJoined).toBe(2);
    expect(l1Board.invite.networkAyat).toBe(4);
    expect(l1Board.points.invites).toBe(2 * 100 + 4 * 10);

    expect(l2Board.invite.joined).toBe(1);
    expect(l2Board.invite.friendsAyat).toBe(4);
    expect(l2Board.invite.networkJoined).toBe(1);
    expect(l2Board.invite.networkAyat).toBe(4);
    expect(l2Board.points.invites).toBe(100 + 4 * 10);

    const directFriends = (await t.as<{ r: Json[] }>(INVITER, `select public.get_invited_friends() as r`))[0].r;
    expect(directFriends.map((f) => [f.firstName, f.ayat])).toEqual([["Level", 0]]);
  });

  it("refuses 2-person (A->B->A) and 3-person (A->B->C->A) circles", async () => {
    const a = uid(301);
    const b = uid(302);
    const c = uid(303);
    await t.addUser(a, "Alpha");
    await t.addUser(b, "Beta");
    await t.addUser(c, "Gamma");

    expect(await claim(b, await inviteCode(a))).toEqual({ status: "claimed" });
    expect(await claim(a, await inviteCode(b))).toEqual({ status: "invalid" });

    expect(await claim(c, await inviteCode(b))).toEqual({ status: "claimed" });
    expect(await claim(a, await inviteCode(c))).toEqual({ status: "invalid" });
  });

  it("removes the whole branch below a voided middle person", async () => {
    const mid = uid(401);
    const leaf = uid(402);
    await t.addUser(mid, "Middle");
    await t.addUser(leaf, "Leaf");

    await claim(mid, await inviteCode(INVITER));
    await claim(leaf, await inviteCode(mid));
    await sync(mid, [0, 1]);
    await sync(leaf, [2, 3, 4]);

    expect((await dashboard(INVITER)).invite.networkJoined).toBe(2);
    expect((await dashboard(INVITER)).invite.networkAyat).toBe(5);

    await t.admin(`update public.referrals set voided_at = now() where referred_id = $1`, [mid]);

    const after = await dashboard(INVITER);
    expect(after.invite.joined).toBe(0);
    expect(after.invite.networkJoined).toBe(0);
    expect(after.invite.networkAyat).toBe(0);
    expect(after.points.invites).toBe(0);
  });

  it("forbids signed-in users and anon from calling referral_network_totals directly", async () => {
    await expect(t.as(INVITER, `select * from public.referral_network_totals($1)`, [INVITER])).rejects.toThrow(
      /permission denied/,
    );
    await expect(t.as(null, `select * from public.referral_network_totals($1)`, [INVITER])).rejects.toThrow(
      /permission denied/,
    );
  });
});
