import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb, utcDay, type TestDb } from "./pglite-supabase";

const READER = "00000000-0000-4000-8000-000000000001";
const FRIEND = "00000000-0000-4000-8000-000000000002";
const HISTORY = ["ramadan_plans", "user_activity_days", "reading_days", "user_stats", "user_onboarding"];

let t: TestDb;

const count = async (table: string, column: string, id: string) =>
  (await t.admin<{ n: number }>(`select count(*)::int as n from ${table} where ${column} = $1`, [id]))[0].n;

beforeAll(async () => {
  t = await createTestDb([
    "20261202000000_profile_details.sql",
    "20261203000000_tafseer.sql",
    "20261205000000_activity_and_feedback.sql",
    "20261208000000_ramadan_plans.sql",
    "20261211000000_account_sync_and_referrals.sql",
    "20261213000001_mobile_profile_activity_delete.sql",
    "20261222000001_profile_choices_and_ramadan_ayahs.sql",
    "20261223000000_delete_my_history.sql",
  ]);
});

beforeEach(async () => {
  await t.reset();
  for (const [id, name] of [[READER, "Amina Rahman"], [FRIEND, "Ibrahim Khalil"]]) {
    await t.addUser(id, name);
    await t.admin(`insert into public.user_activity_days (user_id, day) values ($1, $2)`, [id, utcDay()]);
    await t.admin(`insert into public.reading_days (user_id, day, read_sec) values ($1, $2, 60)`, [id, utcDay()]);
    await t.admin(`insert into public.user_stats (user_id, rewarded_ayat_total) values ($1, 5)`, [id]);
    await t.admin(`insert into public.user_onboarding (user_id, client_updated_at) values ($1, now())`, [id]);
    await t.admin(`update public.profiles set country_code = 'BD', goals = '{daily}' where id = $1`, [id]);
    await t.admin(`insert into auth.sessions (user_id) values ($1), ($1)`, [id]);
    await t.as(id, `select public.get_or_create_invite_code()`);
  }
});

describe("delete_my_history", () => {
  it("erases the reader's history and answers, and keeps the sign-in and invite code", async () => {
    await t.as(READER, `select public.delete_my_history()`);

    for (const table of HISTORY) expect(await count(`public.${table}`, "user_id", READER), table).toBe(0);
    expect(await count("auth.sessions", "user_id", READER)).toBe(0);
    expect(await count("auth.users", "id", READER)).toBe(1);
    expect(await count("public.referral_codes", "user_id", READER)).toBe(1);
    expect(await t.admin(`select full_name, country_code, goals from public.profiles where id = $1`, [READER])).toEqual([
      { full_name: "Amina Rahman", country_code: null, goals: [] },
    ]);
  });

  it("touches nobody else, can be repeated, and is closed to guests", async () => {
    await t.as(READER, `select public.delete_my_history()`);
    await t.as(READER, `select public.delete_my_history()`);
    expect(await count("public.reading_days", "user_id", FRIEND)).toBe(1);
    expect(await count("auth.sessions", "user_id", FRIEND)).toBe(2);
    await expect(t.as(null, `select public.delete_my_history()`)).rejects.toThrow();
  });
});
