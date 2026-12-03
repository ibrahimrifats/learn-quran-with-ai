export type GenderBucket = "male" | "female" | "other" | "unset";

export interface AudienceStats {
  totalSignIns: number;
  /** Always has all four keys, so the UI never checks for missing ones. */
  genders: Record<GenderBucket, number>;
  /** Top countries by users; `code` is null for "not provided". */
  countries: { code: string | null; count: number }[];
  /** Users active per UTC day, last 14 days, oldest first. Days with no one are absent. */
  dailyActive: { day: string; count: number }[];
  monthlyActive: number;
  feedbackCount: number;
}

export interface AdminUserRow {
  id: string;
  name: string | null;
  email: string | null;
  gender: string | null;
  countryCode: string | null;
  firstLoginAt: string;
  lastSeenAt: string;
  createdAt: string;
}

export interface AdminUserRequest {
  /** Null for the first (newest) page. */
  cursor: string | null;
  direction: "after" | "before";
}

export interface AdminUserPage {
  users: AdminUserRow[];
  /** Cursor for the next (older) page; null on the last page. */
  nextCursor: string | null;
  /** Cursor for the previous (newer) page; null on the first page. */
  previousCursor: string | null;
}
