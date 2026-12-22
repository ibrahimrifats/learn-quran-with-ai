/**
 * Shapes of the account API shared by web, iOS and Android
 * (docs/api/mobile-contract.md §9, supabase migration 20261211000000).
 */

/** One local day as a device sends it to `sync_reading`: state, never deltas. */
export interface ReadingDayState {
  /** Local calendar day, "YYYY-MM-DD". */
  day: string;
  readSec: number;
  practiceSec: number;
  ayatCount: number;
  /** Global ayah indices (0..6235) seen that day; only for days the device still knows them. */
  ayah?: number[];
}

export type SyncStatus = "ok" | "throttled";

export interface SyncResult {
  status: SyncStatus;
  newlyRewarded: number;
}

export interface RemoteDay {
  day: string;
  readSec: number;
  practiceSec: number;
  ayat: number;
}

export interface InviteSummary {
  /** Null until the reader first asks for a link. */
  code: string | null;
  clicks: number;
  installs: number;
  joined: number;
  friendsAyat: number;
  /** Total non-voided people across every level below this reader (counts only, never names/ids). */
  networkJoined: number;
  /** Total rewarded ayat across every level below this reader. */
  networkAyat: number;
}

export interface Points {
  own: number;
  invites: number;
  total: number;
}

export interface RemoteDashboard {
  days: RemoteDay[];
  totals: { readSec: number; practiceSec: number; rewardedAyat: number };
  goalMin: number;
  points: Points;
  invite: InviteSummary;
}

export interface InvitedFriend {
  /** First name only, or null when the friend has none on their account. */
  firstName: string | null;
  joinedAt: string;
  ayat: number;
  points: number;
}

export type InvitePlatform = "web" | "ios" | "android";

export type ClaimStatus = "claimed" | "already" | "invalid" | "own_code" | "too_late";

export interface InviteInfo {
  valid: boolean;
  inviterFirstName: string | null;
}
