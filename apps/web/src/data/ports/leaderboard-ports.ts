import type { LeaderboardSnapshot } from "@/types/leaderboard";

/**
 * Public, privacy-safe community leaderboard statistics.
 * Never returns personal data (emails, user IDs, or private activity).
 */
export interface LeaderboardReader {
  getSnapshot(): Promise<LeaderboardSnapshot>;
}
