import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, utcDay, type TestDb } from "./pglite-supabase";

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const INVITER = uid(1);
const FRIEND = uid(2);
const OLD_USER = uid(3);
const PHONE_A = uid(901);
const PHONE_B = uid(902);

type Json = Record<string, unknown>;
let t: TestDb;

/** As the mobile API does: the service role, after checking the app token. */
const api = async (sql: string, params: unknown[] = []) => (await t.admin<{ r: Json }>(`select ${sql} as r`, params))[0].r;
const user = async (id: string | null, sql: string, params: unknown[] = []) =>
  (await t.as<{ r: Json }>(id, `select ${sql} as r`, params))[0].r;

const guestCode = async (phone: string) => (await api(`public.get_or_create_guest_invite_code($1)`, [phone])).code as string;
const guestClaim = (phone: string, code: string) => api(`public.claim_guest_invite($1, $2, 'ios')`, [phone, code]);
const merge = (phone: string, id: string) => api(`public.merge_guest_referral($1, $2)`, [phone, id]);
const accountCode = async (id: string) => (await user(id, `public.get_or_create_invite_code()`)).code as string;
const claim = (id: string, code: string) => user(id, `public.claim_invite($1, 'ios')`, [code]);
const invites = async (id: string) =>
  (await user(id, `public.get_dashboard()`)) as { points: { invites: number }; invite: { joined: number; clicks: number } };

beforeAll(async () => {
  t = await createTestDb([
    "20261211000000_account_sync_and_referrals.sql",
    "20261213000000_mobile_api.sql",
    "20261217000000_multilevel_invites.sql",
    "20261222000000_guest_referrals.sql",
  ]);
});

beforeEach(async () => {
  await t.reset();
  await t.admin(`truncate public.app_installations cascade`);
  for (const phone of [PHONE_A, PHONE_B]) {
    await t.admin(`insert into public.app_installations (id, client_id, platform, key_id) values ($1::uuid, 'noor-ios', 'ios', $1::uuid::text)`, [phone]);
  }
  await t.addUser(INVITER, "Ibrahim Khalil", 30);
  await t.addUser(FRIEND, "Amina Rahman");
  await t.addUser(OLD_USER, "Old Reader", 10);
});

describe("a guest's own code", () => {
  it("is permanent, valid on the invite page, and becomes the account's code", async () => {
    const code = await guestCode(PHONE_A);
    expect(code).toMatch(/^[a-hj-km-np-z2-9]{8}$/);
    expect(await guestCode(PHONE_A)).toBe(code);
    expect(await user(null, `public.get_invite($1)`, [code])).toEqual({ valid: true, inviterFirstName: null });

    expect(await merge(PHONE_A, FRIEND)).toEqual({ code, claim: null });
    expect(await accountCode(FRIEND)).toBe(code);
    expect(await user(null, `public.get_invite($1)`, [code])).toEqual({ valid: true, inviterFirstName: "Amina" });
  });

  it("points to the account when the account already had a code", async () => {
    const own = await accountCode(INVITER);
    const guest = await guestCode(PHONE_A);
    expect(await merge(PHONE_A, INVITER)).toEqual({ code: own, claim: null });

    expect(await claim(FRIEND, guest)).toEqual({ status: "claimed" });
    expect((await invites(INVITER)).invite.joined).toBe(1);
    await t.as(null, `select public.record_invite_click($1, 'web')`, [guest]);
    expect((await invites(INVITER)).invite.clicks).toBe(1);
  });

  it("stays with the first account that signs in on the phone", async () => {
    const code = await guestCode(PHONE_A);
    await merge(PHONE_A, INVITER);
    expect(await merge(PHONE_A, FRIEND)).toEqual({ code: null, claim: null });
    expect(await accountCode(INVITER)).toBe(code);
    expect(await accountCode(FRIEND)).not.toBe(code);
  });
});

describe("a code used by a guest", () => {
  it("earns nothing until sign-in, then counts once however often merge runs", async () => {
    const code = await accountCode(INVITER);
    expect(await guestClaim(PHONE_B, code.toUpperCase())).toEqual({ status: "pending" });
    expect((await invites(INVITER)).points.invites).toBe(0);

    expect((await merge(PHONE_B, FRIEND)).claim).toBe("claimed");
    expect((await merge(PHONE_B, FRIEND)).claim).toBeNull();
    expect(await invites(INVITER)).toMatchObject({ points: { invites: 100 }, invite: { joined: 1 } });
  });

  it("can be used once per installation, whatever account signs in", async () => {
    await guestClaim(PHONE_B, await accountCode(INVITER));
    await merge(PHONE_B, FRIEND);
    expect(await guestClaim(PHONE_B, await accountCode(OLD_USER))).toEqual({ status: "already" });
    const second = uid(4);
    await t.addUser(second, "Second Account");
    expect((await merge(PHONE_B, second)).claim).toBeNull();
    expect((await invites(INVITER)).invite.joined).toBe(1);
  });

  it("refuses unknown codes and the guest's own, before and after sign-in", async () => {
    expect(await guestClaim(PHONE_A, "zzzzzzzz")).toEqual({ status: "invalid" });
    expect(await guestClaim(PHONE_A, "nope")).toEqual({ status: "invalid" });
    const own = await guestCode(PHONE_A);
    expect(await guestClaim(PHONE_A, own)).toEqual({ status: "own_code" });
    await merge(PHONE_A, INVITER);
    expect(await guestClaim(PHONE_A, own)).toEqual({ status: "own_code" });
  });

  it("does not pay for an account older than 7 days", async () => {
    await guestClaim(PHONE_B, await accountCode(INVITER));
    expect((await merge(PHONE_B, OLD_USER)).claim).toBe("too_late");
    expect((await invites(INVITER)).points.invites).toBe(0);
  });
});

describe("two guests", () => {
  it("waits for the inviter's sign-in, even when that is weeks after the friend's", async () => {
    await guestClaim(PHONE_B, await guestCode(PHONE_A));
    expect((await merge(PHONE_B, FRIEND)).claim).toBe("claimed");
    await t.admin(`update auth.users set created_at = now() - interval '40 days' where id = $1`, [FRIEND]);

    await merge(PHONE_A, INVITER);
    expect(await invites(INVITER)).toMatchObject({ points: { invites: 100 }, invite: { joined: 1 } });

    await user(FRIEND, `public.sync_reading($1::jsonb)`, [JSON.stringify([{ day: utcDay(), ayah: [1, 2] }])]);
    expect((await invites(INVITER)).points.invites).toBe(120);
  });

  it("keeps one inviter while the first is still pending", async () => {
    expect(await claim(FRIEND, await guestCode(PHONE_A))).toEqual({ status: "claimed" });
    expect(await claim(FRIEND, await accountCode(INVITER))).toEqual({ status: "already" });
  });

  it("never lets two guests invite each other", async () => {
    await guestClaim(PHONE_B, await guestCode(PHONE_A));
    await guestClaim(PHONE_A, await guestCode(PHONE_B));
    const other = uid(5);
    await t.addUser(other, "Other");
    await merge(PHONE_B, FRIEND);
    expect((await merge(PHONE_A, other)).claim).toBe("invalid");
    expect((await invites(other)).invite.joined).toBe(1);
    expect((await invites(FRIEND)).invite.joined).toBe(0);
  });

  it("does not let one person with two phones invite themselves", async () => {
    await guestClaim(PHONE_B, await guestCode(PHONE_A));
    await merge(PHONE_B, FRIEND);
    await merge(PHONE_A, FRIEND);
    expect((await invites(FRIEND)).points.invites).toBe(0);
  });
});

describe("access", () => {
  it("keeps guest tables and functions away from the public key", async () => {
    for (const id of [null, FRIEND]) {
      await expect(t.as(id, `select * from public.guest_referral_codes`)).rejects.toThrow(/permission denied/);
      await expect(t.as(id, `select public.merge_guest_referral($1, $2)`, [PHONE_A, FRIEND])).rejects.toThrow(/permission denied/);
      await expect(t.as(id, `select public.use_invite_code($1, 'x', 'ios')`, [FRIEND])).rejects.toThrow(/permission denied/);
      await expect(t.as(id, `select public.join_inviter($1, $2, 'ios')`, [FRIEND, INVITER])).rejects.toThrow(/permission denied/);
    }
  });

  it("deletes a guest's link to an account with the account", async () => {
    await guestCode(PHONE_A);
    await merge(PHONE_A, FRIEND);
    await t.admin(`delete from auth.users where id = $1`, [FRIEND]);
    expect(await t.admin(`select * from public.guest_referral_codes`)).toEqual([]);
  });
});
