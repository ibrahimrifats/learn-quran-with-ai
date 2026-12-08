export type GenderBucket = "male" | "female" | "other" | "unset";

export type FeedbackTypeBucket = "idea" | "bug" | "content" | "praise" | "unset";

export interface FeedbackStats {
  total: number;
  ratedCount: number;
  averageRating: number | null;
  withMessageCount: number;
  signedInCount: number;
  guestCount: number;
  last7Days: number;
  byType: Record<FeedbackTypeBucket, number>;
  byArea: { area: string; count: number }[];
  byRating: Record<"1" | "2" | "3" | "4" | "5", number>;
}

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
  ramadanPlanCount?: number;
  feedbackStats: FeedbackStats;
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

export interface AdminFeedbackRow {
  id: string;
  feedbackType: "bug" | "idea" | "content" | "praise" | null;
  area: string | null;
  ayahRef: string | null;
  translationName: string | null;
  rating: number | null;
  message: string | null;
  locale: string | null;
  pagePath: string | null;
  deviceInfo: Record<string, unknown> | null;
  createdAt: string;
  /** Null for guests. */
  userId: string | null;
  /** A guest's typed email, or a signed-in user's account email (from profiles). */
  email: string | null;
  /** Signed-in users only. */
  name: string | null;
}

export interface AdminFeedbackPage {
  items: AdminFeedbackRow[];
  /** Cursor for older feedback; null when there is none. */
  nextCursor: string | null;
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
