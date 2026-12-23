import type { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSupabase } from "@/lib/supabase/admin";

import { createSupabaseMobileDeps, guardMobileRequest, mobileError, mobileJson, readMobileJsonBody } from "./mobile-guard";

/** Accepts what people paste: any case, or the whole link. The database decides whether it exists. */
export const guestClaimSchema = z.object({
  code: z
    .string()
    .max(200)
    .transform((value) => value.trim().replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").at(-1)!.toLowerCase()),
});

interface InviteAction {
  rpc: "get_or_create_guest_invite_code" | "claim_guest_invite" | "merge_guest_referral";
}

/**
 * One handler for the three invite routes. Who the guest is comes from the
 * attested app token, never from the body, so nobody can act for another phone.
 */
export async function handleGuestInvite(request: NextRequest, { rpc }: InviteAction): Promise<NextResponse> {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "invite",
    requireAppToken: true,
    userAuth: rpc === "merge_guest_referral" ? "required" : "none",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const { installationId, clientId, userId } = guard.context;
  // A raw debug token has no installation row to attach a code to.
  if (!z.uuid().safeParse(installationId).success) return mobileError(401, "installation_required");

  const args: Record<string, unknown> = { p_installation_id: installationId };
  if (rpc === "claim_guest_invite") {
    const parsed = await readMobileJsonBody(request, guestClaimSchema);
    if (!parsed.ok) return parsed.response;
    args.p_code = parsed.data.code;
    args.p_platform = clientId === "noor-android" ? "android" : "ios";
  } else if (rpc === "merge_guest_referral") {
    args.p_user_id = userId;
  }

  const { data, error } = await admin.rpc(rpc, args);
  if (error) return mobileError(500, "invite_failed");
  return mobileJson(data);
}
