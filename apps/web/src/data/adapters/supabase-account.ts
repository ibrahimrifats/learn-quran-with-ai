import { z } from "zod";

import type { AccountSyncPort, InvitePort } from "@/data/ports/account-ports";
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
 * The account API through Supabase RPCs (migration 20261211000000). All rules
 * (who may write, the daily cap, points) live in the database; this adapter
 * only calls the functions and validates what comes back, so a surprise
 * from the server becomes an error, never a broken screen.
 */

/** The one Supabase method used: a structural type, so tests pass a fake. */
export interface RpcClient {
  rpc(fn: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export type LoadRpcClient = () => Promise<RpcClient | null>;

const count = z.number().int().nonnegative();

const syncResultSchema = z.object({ status: z.enum(["ok", "throttled"]), newlyRewarded: count });

const dashboardSchema = z.object({
  days: z.array(z.object({ day: z.string(), readSec: count, practiceSec: count, ayat: count })),
  totals: z.object({ readSec: count, practiceSec: count, rewardedAyat: count }),
  goalMin: count,
  points: z.object({ own: count, invites: count, total: count }),
  invite: z.object({
    code: z.string().nullable(),
    clicks: count,
    installs: count,
    joined: count,
    friendsAyat: count,
    networkJoined: count,
    networkAyat: count,
  }),
});

const friendsSchema = z.array(
  z.object({ firstName: z.string().nullable(), joinedAt: z.string(), ayat: count, points: count }),
);

const claimSchema = z.object({ status: z.enum(["claimed", "already", "invalid", "own_code", "too_late"]) });
const codeSchema = z.object({ code: z.string() });
const inviteInfoSchema = z.object({ valid: z.boolean(), inviterFirstName: z.string().nullable().optional() });

export class SupabaseAccount implements AccountSyncPort, InvitePort {
  constructor(private readonly loadClient: LoadRpcClient) {}

  private async call<T>(fn: string, args: Record<string, unknown>, schema: z.ZodType<T>): Promise<T> {
    const client = await this.loadClient();
    if (!client) throw new Error("Sign-in is not configured");

    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(`${fn} failed: ${error.message}`);
    return schema.parse(data);
  }

  syncReading(days: ReadingDayState[], goalMin: number | null): Promise<SyncResult> {
    return this.call("sync_reading", { p_days: days, p_goal_min: goalMin }, syncResultSchema);
  }

  dashboard(): Promise<RemoteDashboard> {
    return this.call("get_dashboard", {}, dashboardSchema);
  }

  async myCode(): Promise<string> {
    return (await this.call("get_or_create_invite_code", {}, codeSchema)).code;
  }

  async claim(code: string, platform: InvitePlatform): Promise<ClaimStatus> {
    return (await this.call("claim_invite", { p_code: code, p_platform: platform }, claimSchema)).status;
  }

  friends(before: string | null): Promise<InvitedFriend[]> {
    return this.call("get_invited_friends", { p_limit: 50, p_before: before }, friendsSchema);
  }

  async info(code: string): Promise<InviteInfo> {
    const result = await this.call("get_invite", { p_code: code }, inviteInfoSchema);
    return { valid: result.valid, inviterFirstName: result.inviterFirstName ?? null };
  }

  async recordClick(code: string, platform: InvitePlatform): Promise<void> {
    await this.call("record_invite_click", { p_code: code, p_platform: platform }, z.unknown());
  }
}
