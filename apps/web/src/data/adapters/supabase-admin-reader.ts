import type { SupabaseClient } from "@supabase/supabase-js";

import type { AdminStatsReader } from "@/data/ports/admin-ports";
import type { AdminUserPage, AdminUserRequest, AdminUserRow, AudienceStats } from "@/types/admin";

const MAX_PAGE_SIZE = 100;

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  gender: string | null;
  country_code: string | null;
  first_login_at: string;
  last_seen_at: string;
  created_at: string;
}

/** Cursor = "<created_at>|<id>". Keyset pagination: cost stays flat on page 1000. */
export function encodeCursor(row: { createdAt: string; id: string }): string {
  return `${row.createdAt}|${row.id}`;
}

export function decodeCursor(cursor: string | null): { createdAt: string; id: string } | null {
  if (!cursor) return null;
  const [createdAt, id] = cursor.split("|");
  const isValid =
    /^\d{4}-\d{2}-\d{2}T[\d:.+Z-]+$/.test(createdAt ?? "") && /^[0-9a-f-]{36}$/i.test(id ?? "");
  return isValid ? { createdAt, id } : null;
}

export class SupabaseAdminReader implements AdminStatsReader {
  constructor(private readonly client: SupabaseClient) {}

  async audienceStats(): Promise<AudienceStats> {
    const { data, error } = await this.client.rpc("admin_audience_stats");
    if (error || !data) throw new Error(`admin_audience_stats failed: ${error?.message ?? "no data"}`);

    const genders = data.genders ?? {};
    return {
      totalSignIns: Number(data.total ?? 0),
      genders: {
        male: Number(genders.male ?? 0),
        female: Number(genders.female ?? 0),
        other: Number(genders.other ?? 0),
        unset: Number(genders.unset ?? 0),
      },
      countries: (data.countries ?? []).map((row: { code: string | null; count: number }) => ({
        code: row.code,
        count: Number(row.count),
      })),
      dailyActive: (data.dailyActive ?? []).map((row: { day: string; count: number }) => ({
        day: row.day,
        count: Number(row.count),
      })),
      monthlyActive: Number(data.monthlyActive ?? 0),
      feedbackCount: Number(data.feedbackCount ?? 0),
    };
  }

  async users(request: AdminUserRequest, pageSize: number): Promise<AdminUserPage> {
    const size = Math.min(Math.max(1, pageSize), MAX_PAGE_SIZE);
    const cursor = decodeCursor(request.cursor);
    const goingBack = request.direction === "before" && cursor !== null;

    let query = this.client
      .from("profiles")
      .select("id, full_name, email, gender, country_code, first_login_at, last_seen_at, created_at")
      .order("created_at", { ascending: goingBack })
      .order("id", { ascending: goingBack })
      .limit(size + 1); // one extra row tells us whether another page exists in that direction

    if (cursor) {
      const op = goingBack ? "gt" : "lt";
      query = query.or(
        `created_at.${op}.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.${op}.${cursor.id})`,
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(`admin users failed: ${error.message}`);

    const rows = (data ?? []) as ProfileRow[];
    const hasMoreInDirection = rows.length > size;
    const pageRows = rows.slice(0, size);
    if (goingBack) pageRows.reverse(); // back to newest-first for display

    const users: AdminUserRow[] = pageRows.map((row) => ({
      id: row.id,
      name: row.full_name,
      email: row.email,
      gender: row.gender,
      countryCode: row.country_code,
      firstLoginAt: row.first_login_at,
      lastSeenAt: row.last_seen_at,
      createdAt: row.created_at,
    }));

    const first = users[0];
    const last = users.at(-1);
    // Going back, the page we came from is always "next". Going forward,
    // "previous" exists whenever we started from a cursor.
    const hasNext = goingBack ? true : hasMoreInDirection;
    const hasPrevious = goingBack ? hasMoreInDirection : cursor !== null;

    return {
      users,
      nextCursor: hasNext && last ? encodeCursor(last) : null,
      previousCursor: hasPrevious && first ? encodeCursor(first) : null,
    };
  }
}
