import type { SupabaseClient } from "@supabase/supabase-js";

import type { AdminStatsReader } from "@/data/ports/admin-ports";
import type {
  AdminFeedbackPage,
  AdminFeedbackRow,
  AdminUserPage,
  AdminUserRequest,
  AdminUserRow,
  AudienceStats,
} from "@/types/admin";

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

interface FeedbackDbRow {
  id: string;
  user_id: string | null;
  email: string | null;
  feedback_type: "bug" | "idea" | "content" | "praise" | null;
  area: string | null;
  ayah_ref: string | null;
  translation_name: string | null;
  rating: number | null;
  message: string | null;
  locale: string | null;
  page_path: string | null;
  device_info: Record<string, unknown> | null;
  created_at: string;
}

type SenderProfile = Pick<ProfileRow, "id" | "full_name" | "email">;

/**
 * Feedback rows from signed-in users keep only their user id (the email
 * lives once, in profiles, and stays current if it changes). This joins
 * them for display; a guest's typed email is used as is.
 */
export function withSenders(rows: FeedbackDbRow[], profiles: SenderProfile[]): AdminFeedbackRow[] {
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  return rows.map((row) => {
    const profile = row.user_id ? byId.get(row.user_id) : undefined;
    return {
      id: row.id,
      feedbackType: row.feedback_type ?? null,
      area: row.area ?? null,
      ayahRef: row.ayah_ref ?? null,
      translationName: row.translation_name ?? null,
      rating: row.rating,
      message: row.message,
      locale: row.locale,
      pagePath: row.page_path,
      deviceInfo: row.device_info ?? null,
      createdAt: row.created_at,
      userId: row.user_id,
      email: row.email ?? profile?.email ?? null,
      name: profile?.full_name ?? null,
    };
  });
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
    const fb = data.feedbackStats ?? {};
    const byType = fb.byType ?? {};
    const byRating = fb.byRating ?? {};
    const feedbackCount = Number(data.feedbackCount ?? 0);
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
      feedbackCount,
      ramadanPlanCount: Number(data.ramadanPlanCount ?? 0),
      feedbackStats: {
        total: Number(fb.total ?? feedbackCount),
        ratedCount: Number(fb.ratedCount ?? 0),
        averageRating: fb.averageRating === null || fb.averageRating === undefined ? null : Number(fb.averageRating),
        withMessageCount: Number(fb.withMessageCount ?? 0),
        signedInCount: Number(fb.signedInCount ?? 0),
        guestCount: Number(fb.guestCount ?? 0),
        last7Days: Number(fb.last7Days ?? 0),
        byType: {
          idea: Number(byType.idea ?? 0),
          bug: Number(byType.bug ?? 0),
          content: Number(byType.content ?? 0),
          praise: Number(byType.praise ?? 0),
          unset: Number(byType.unset ?? 0),
        },
        byArea: (fb.byArea ?? []).map((row: { area: string; count: number }) => ({
          area: String(row.area),
          count: Number(row.count),
        })),
        byRating: {
          "1": Number(byRating["1"] ?? 0),
          "2": Number(byRating["2"] ?? 0),
          "3": Number(byRating["3"] ?? 0),
          "4": Number(byRating["4"] ?? 0),
          "5": Number(byRating["5"] ?? 0),
        },
      },
    };
  }

  async feedback(cursorParam: string | null, pageSize: number): Promise<AdminFeedbackPage> {
    const size = Math.min(Math.max(1, pageSize), MAX_PAGE_SIZE);
    const cursor = decodeCursor(cursorParam);

    let query = this.client
      .from("feedback")
      .select(
        "id, user_id, email, feedback_type, area, ayah_ref, translation_name, rating, message, locale, page_path, device_info, created_at",
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(size + 1);

    if (cursor) {
      query = query.or(
        `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(`admin feedback failed: ${error.message}`);

    const rows = (data ?? []) as FeedbackDbRow[];
    const pageRows = rows.slice(0, size);

    // One extra query for the whole page (not one per row): at most `size` ids.
    const userIds = [...new Set(pageRows.flatMap((row) => (row.user_id ? [row.user_id] : [])))];
    let profiles: SenderProfile[] = [];
    if (userIds.length > 0) {
      const result = await this.client.from("profiles").select("id, full_name, email").in("id", userIds);
      if (result.error) throw new Error(`admin feedback senders failed: ${result.error.message}`);
      profiles = (result.data ?? []) as SenderProfile[];
    }

    const items = withSenders(pageRows, profiles);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > size && last ? encodeCursor(last) : null };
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
