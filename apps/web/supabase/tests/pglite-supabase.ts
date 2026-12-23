import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";

/**
 * A throwaway Postgres (PGlite: real Postgres compiled to WASM) with just
 * enough of Supabase to run our migrations: the API roles, `auth.users`,
 * `auth.uid()` and `profiles`. No Docker, no network, a fresh database per
 * test file.
 *
 * `auth.uid()` reads `request.jwt.claim.sub`, as Supabase does, so tests act
 * as a user with `as(userId)` and RLS and grants apply for real.
 */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;

  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb,
    created_at timestamptz not null default now()
  );
  create table auth.sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant execute on function auth.uid() to anon, authenticated;

  create table public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    full_name text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
`;

export function migrationSql(fileName: string) {
  return readFileSync(fileURLToPath(new URL(`../migrations/${fileName}`, import.meta.url)), "utf8");
}

export interface TestDb {
  db: PGlite;
  /** Creates an auth user (and profile) created `daysAgo` days ago. */
  addUser(id: string, fullName: string | null, daysAgo?: number): Promise<void>;
  /** Runs one query as this user (role `authenticated`), or as a guest (`anon`) with null. */
  as<T>(userId: string | null, sql: string, params?: unknown[]): Promise<T[]>;
  /** Runs one statement as the database owner (bypasses RLS), for setup and checks. */
  admin<T>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Empties every table that hangs off auth.users: a clean slate without rebooting Postgres (~1 s). */
  reset(): Promise<void>;
}

export async function createTestDb(migrations: string[]): Promise<TestDb> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of migrations) await db.exec(migrationSql(file));

  const admin = async <T>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;

  return {
    db,
    admin,
    async reset() {
      await db.exec(`truncate auth.users cascade`);
    },
    async addUser(id, fullName, daysAgo = 0) {
      await admin(`insert into auth.users (id, created_at) values ($1, now() - make_interval(days => $2))`, [id, daysAgo]);
      await admin(`insert into public.profiles (id, full_name) values ($1, $2)`, [id, fullName]);
    },
    async as<T>(userId: string | null, sql: string, params: unknown[] = []) {
      return db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
        await tx.exec(`set local role ${userId ? "authenticated" : "anon"}`);
        return (await tx.query<T>(sql, params)).rows;
      });
    },
  };
}

/** "YYYY-MM-DD" for UTC today plus `offset` days: the server's view of the date. */
export function utcDay(offset = 0) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
