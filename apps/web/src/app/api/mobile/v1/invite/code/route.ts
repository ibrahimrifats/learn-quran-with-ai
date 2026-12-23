import type { NextRequest } from "next/server";

import { handleGuestInvite } from "@/lib/mobile/guest-invites";

/** The invite code of a reader who has not signed in: the same one forever. */
export async function POST(request: NextRequest) {
  return handleGuestInvite(request, { rpc: "get_or_create_guest_invite_code" });
}
