import type {
  ClaimStatus,
  InviteInfo,
  InvitedFriend,
  InvitePlatform,
  ReadingDayState,
  RemoteDashboard,
  SyncResult,
} from "@/types/account";

/**
 * The signed-in reader's dashboard on the server. Every method needs a
 * session and throws without one; callers check the user first.
 */
export interface AccountSyncPort {
  /** Sends day STATE (never deltas): safe to retry. `goalMin` saves the daily goal too. */
  syncReading(days: ReadingDayState[], goalMin: number | null): Promise<SyncResult>;
  /** Last year of days, totals, points and the invite summary, in one call. */
  dashboard(): Promise<RemoteDashboard>;
}

/** Invite links and the points they earn. */
export interface InvitePort {
  /** The reader's permanent code, created on first call. */
  myCode(): Promise<string>;
  /** Links this new account to the inviter. Idempotent. */
  claim(code: string, platform: InvitePlatform): Promise<ClaimStatus>;
  /** Friends this reader invited, newest first, 50 per page; `before` is the last `joinedAt` seen. */
  friends(before: string | null): Promise<InvitedFriend[]>;
  /** For the invite page, without an account: whether the code exists and who sent it. */
  info(code: string): Promise<InviteInfo>;
  /** Counts one link open (no account needed). Earns nothing. */
  recordClick(code: string, platform: InvitePlatform): Promise<void>;
}
