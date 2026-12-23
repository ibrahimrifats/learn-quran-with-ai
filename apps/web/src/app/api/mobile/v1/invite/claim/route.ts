import type { NextRequest } from "next/server";

import { handleGuestInvite } from "@/lib/mobile/guest-invites";

/** A guest uses a friend's code. Points count only after sign-in. */
export async function POST(request: NextRequest) {
  return handleGuestInvite(request, { rpc: "claim_guest_invite" });
}
