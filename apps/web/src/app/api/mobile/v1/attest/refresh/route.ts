import type { NextRequest } from "next/server";
import { z } from "zod";

import { verifyIosAssertion } from "@/lib/mobile/app-attest";
import { signAppToken, type AppTokenEnvironment } from "@/lib/mobile/app-token";
import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  hashIdentifier,
  isValidDebugToken,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import { verifyDeviceSignature } from "@/lib/mobile/play-integrity";
import { getAdminSupabase } from "@/lib/supabase/admin";

const debugRefreshSchema = z.object({
  clientId: z.enum(["noor-ios", "noor-android"]).default("noor-ios"),
  debugToken: z.string().min(16).max(256),
});

const iosRefreshSchema = z.object({
  clientId: z.literal("noor-ios"),
  installationId: z.string().uuid(),
  challenge: z.string().min(16).max(128),
  assertion: z.string().min(1).max(16_384),
  appVersion: z.string().max(32).optional(),
});

const androidRefreshSchema = z.object({
  clientId: z.literal("noor-android"),
  installationId: z.string().uuid(),
  challenge: z.string().min(16).max(128),
  /** Base64 SHA256withECDSA over the challenge, by the key sent at registration. */
  signature: z.string().min(1).max(512),
  appVersion: z.string().max(32).optional(),
});

const refreshSchema = z.union([debugRefreshSchema, iosRefreshSchema, androidRefreshSchema]);

export async function POST(request: NextRequest) {
  const admin = getAdminSupabase();
  if (!admin) return mobileError(503, "mobile_api_not_configured");

  const guard = await guardMobileRequest(request, {
    group: "attest",
    requireAppToken: false,
    userAuth: "none",
    deps: createSupabaseMobileDeps(admin),
  });
  if (!guard.ok) return guard.response;

  const parsed = await readMobileJsonBody(request, refreshSchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  // 1. Simulator / CI debug refresh (strictly disabled in production).
  if ("debugToken" in body) {
    if (!isValidDebugToken(body.debugToken)) {
      return mobileError(401, "invalid_debug_token");
    }
    const debugKeyId = `debug:${hashIdentifier(body.debugToken)}`;
    const { data: installation } = await admin
      .from("app_installations")
      .select("id, revoked_at")
      .eq("client_id", body.clientId)
      .eq("key_id", debugKeyId)
      .maybeSingle();

    if (!installation || installation.revoked_at !== null) {
      return mobileError(401, "installation_revoked");
    }

    try {
      const signed = signAppToken({
        installationId: installation.id as string,
        clientId: body.clientId,
        environment: "debug",
      });
      return mobileJson({
        installationId: installation.id,
        appToken: signed.token,
        expiresAt: signed.expiresAt,
        expiresIn: signed.expiresIn,
      });
    } catch {
      return mobileError(503, "mobile_token_not_configured");
    }
  }

  // 2. Load installation + client metadata.
  const { data: installation, error: lookupError } = await admin
    .from("app_installations")
    .select(
      "id, client_id, public_key_pem, sign_count, environment, revoked_at, app_clients(bundle_id, apple_team_id, enabled)",
    )
    .eq("id", body.installationId)
    .eq("client_id", body.clientId)
    .maybeSingle();

  if (lookupError) return mobileError(500, "refresh_failed");
  if (!installation || installation.revoked_at !== null) {
    return mobileError(401, "installation_revoked");
  }

  const client = Array.isArray(installation.app_clients)
    ? installation.app_clients[0]
    : (installation.app_clients as {
        bundle_id: string;
        apple_team_id: string | null;
        enabled: boolean;
      } | null);

  if (!client || !client.enabled) {
    return mobileError(403, "client_disabled");
  }
  if (!installation.public_key_pem || ("assertion" in body && !client.apple_team_id)) {
    return mobileError(401, "installation_not_attested");
  }

  // 3. Consume single-use refresh challenge.
  const nowIso = new Date().toISOString();
  const { data: consumed } = await admin
    .from("attest_challenges")
    .update({ consumed_at: nowIso, installation_id: body.installationId })
    .eq("nonce", body.challenge)
    .eq("client_id", body.clientId)
    .eq("purpose", "refresh")
    .is("consumed_at", null)
    .gt("expires_at", nowIso)
    .select("nonce")
    .maybeSingle();

  if (!consumed) {
    return mobileError(401, "invalid_or_expired_challenge");
  }

  // 4a. Android: the signature is over a challenge that was just used up, so it cannot be replayed.
  if ("signature" in body) {
    if (!verifyDeviceSignature(installation.public_key_pem as string, body.challenge, body.signature)) {
      return mobileError(401, "assertion_failed");
    }
    await admin
      .from("app_installations")
      .update({ last_seen_at: nowIso, ...(body.appVersion ? { app_version: body.appVersion } : {}) })
      .eq("id", body.installationId);
    return issueToken(installation.id as string, body.clientId, installation.environment as AppTokenEnvironment);
  }

  // 4b. iOS: verify assertion signature & monotonic sign_count.
  const verified = verifyIosAssertion({
    assertionBase64: body.assertion,
    payload: body.challenge,
    publicKeyPem: installation.public_key_pem as string,
    bundleIdentifier: client.bundle_id,
    teamIdentifier: client.apple_team_id!,
    signCount: Number(installation.sign_count),
  });

  if (!verified.ok) {
    return mobileError(401, "assertion_failed");
  }

  // 5. Advance sign_count atomically to guard against concurrent replays.
  const { data: updated, error: updateError } = await admin
    .from("app_installations")
    .update({
      sign_count: verified.signCount,
      last_seen_at: nowIso,
      ...(body.appVersion ? { app_version: body.appVersion } : {}),
    })
    .eq("id", body.installationId)
    .lt("sign_count", verified.signCount)
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    return mobileError(401, "assertion_replay");
  }

  return issueToken(installation.id as string, body.clientId, installation.environment as AppTokenEnvironment);
}

function issueToken(installationId: string, clientId: "noor-ios" | "noor-android", environment: AppTokenEnvironment) {
  try {
    const signed = signAppToken({ installationId, clientId, environment });
    return mobileJson({
      installationId,
      appToken: signed.token,
      expiresAt: signed.expiresAt,
      expiresIn: signed.expiresIn,
    });
  } catch {
    return mobileError(503, "mobile_token_not_configured");
  }
}
