import { beforeAll, describe, expect, it } from "vitest";

import { createTestDb, migrationSql, type TestDb } from "./pglite-supabase";

let t: TestDb;

beforeAll(async () => {
  t = await createTestDb(["20261203000000_tafseer.sql"]);
  // Only the column's table: the full Ramadan migration also needs the admin tables.
  await t.db.exec(`create table public.ramadan_plans (user_id uuid primary key)`);
  await t.db.exec(migrationSql("20261222000001_profile_choices_and_ramadan_ayahs.sql"));
  // Supabase grants this on new tables by default; plain Postgres does not.
  await t.db.exec(`grant select on public.tafseer_sources, public.tafseer_entries to anon, authenticated`);
  await t.db.exec(`
    insert into public.tafseer_sources (id, name, language_code, priority)
    values ('bn_a', 'A', 'bn', 1), ('bn_b', 'B', 'bn', 2), ('en_a', 'E', 'en', 1);
    insert into public.tafseer_entries (source_id, surah, ayah_from, ayah_to, paragraphs) values
      ('bn_a', 1, 6, 7, array['ab']), ('bn_a', 1, 1, 1, array['ab']),
      ('bn_b', 1, 2, 2, array['lower priority']), ('bn_b', 2, 1, 5, array['only source']),
      ('en_a', 3, 1, 1, array['english']);
  `);
});

describe("tafseer_coverage", () => {
  it("gives each surah's best source, its ranges in order, and nothing of other languages", async () => {
    const rows = await t.as<{ surah: number; ranges: number[][]; bytes: string }>(null, `select * from public.tafseer_coverage('bn')`);
    expect(rows.map((row) => [row.surah, row.ranges])).toEqual([[1, [[1, 1], [6, 7]]], [2, [[1, 5]]]]);
    expect(Number(rows[0].bytes)).toBe(12);
  });
});

describe("new columns", () => {
  it("refuse a malformed reminder time and ayat that are not a list", async () => {
    await t.addUser("00000000-0000-4000-8000-000000000001", "Reader");
    await t.admin(`update public.profiles set daily_reminder_at = '06:30', translation_id = 'bengali_rwwad'`);
    await expect(t.admin(`update public.profiles set daily_reminder_at = '25:00'`)).rejects.toThrow(/check constraint/);
    await expect(
      t.admin(`insert into public.ramadan_plans values ('00000000-0000-4000-8000-000000000001', '{}'::jsonb)`),
    ).rejects.toThrow(/check constraint/);
  });
});
