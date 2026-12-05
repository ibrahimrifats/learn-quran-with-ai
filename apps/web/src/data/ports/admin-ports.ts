import type { AdminFeedbackPage, AdminUserPage, AdminUserRequest, AudienceStats } from "@/types/admin";

/**
 * Operator-only reads. Only code that has already passed `requireAdmin()`
 * may call this port: it is backed by a key that bypasses Row Level Security.
 */
export interface AdminStatsReader {
  audienceStats(): Promise<AudienceStats>;
  /** Newest users first, `pageSize` per page, with cursors for both directions. */
  users(request: AdminUserRequest, pageSize: number): Promise<AdminUserPage>;
  /** Newest feedback first, with the sender's email (typed by a guest, or the account's). */
  feedback(cursor: string | null, pageSize: number): Promise<AdminFeedbackPage>;
}
