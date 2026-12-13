import { randomBytes } from "node:crypto";

import type { NextRequest } from "next/server";

import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  mobileError,
  mobileJson,
} from "@/lib/mobile/mobile-guard";
import { getAdminSupabase } from "@/lib/supabase/admin";

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const VALID_PURPOSES = new Set(["register", "refresh"]);

export async function GET(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "attest",
    requireAppToken: false,
    userAuth: "none",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const clientId = request.nextUrl.searchParams.get("clientId")?.trim() || "noor-ios";
  const purpose = request.nextUrl.searchParams.get("purpose")?.trim() || "register";
  if (!VALID_PURPOSES.has(purpose)) {
    return mobileError(400, "invalid_purpose");
  }

  const { data: client, error: clientError } = await admin
    .from("app_clients")
    .select("id, enabled")
    .eq("id", clientId)
    .maybeSingle();

  if (clientError) return mobileError(500, "challenge_failed");
  if (!client) return mobileError(400, "unknown_client");
  if (!client.enabled) return mobileError(403, "client_disabled");

  const nonce = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS).toISOString();

  const { error: insertError } = await admin.from("attest_challenges").insert({
    nonce,
    client_id: clientId,
    purpose,
    expires_at: expiresAt,
  });

  if (insertError) return mobileError(500, "challenge_failed");

  return mobileJson({ nonce, expiresAt });
}
