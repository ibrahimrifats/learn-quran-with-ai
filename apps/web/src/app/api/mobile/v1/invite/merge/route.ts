import type { NextRequest } from "next/server";

import { handleGuestInvite } from "@/lib/mobile/guest-invites";

/** Right after sign-in: the guest's code and the code they used move to the account. Safe to repeat. */
export async function POST(request: NextRequest) {
  return handleGuestInvite(request, { rpc: "merge_guest_referral" });
}
