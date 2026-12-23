import type { NextRequest } from "next/server";
import { z } from "zod";

import { verifyIosAttestation } from "@/lib/mobile/app-attest";
import { MIN_SECRET_BYTES, signAppToken } from "@/lib/mobile/app-token";
import {
  createSupabaseMobileDeps,
  guardMobileRequest,
  hashIdentifier,
  isValidDebugToken,
  mobileError,
  mobileJson,
  readMobileJsonBody,
} from "@/lib/mobile/mobile-guard";
import { parseDeviceKey, registrationNonce, verifyPlayIntegrity } from "@/lib/mobile/play-integrity";
import { getAdminSupabase } from "@/lib/supabase/admin";

const debugRegisterSchema = z.object({
  clientId: z.enum(["noor-ios", "noor-android"]).default("noor-ios"),
  debugToken: z.string().min(16).max(256),
  appVersion: z.string().max(32).optional(),
});

const iosRegisterSchema = z.object({
  clientId: z.literal("noor-ios"),
  keyId: z.string().min(1).max(256),
  attestation: z.string().min(1).max(32_768),
  challenge: z.string().min(16).max(128),
  appVersion: z.string().max(32).optional(),
});

const androidRegisterSchema = z.object({
  clientId: z.literal("noor-android"),
  integrityToken: z.string().min(1).max(16_384),
  /** Base64 SPKI of the P-256 key the app made in its Android Keystore. */
  publicKey: z.string().min(1).max(512),
  challenge: z.string().min(16).max(128),
  appVersion: z.string().max(32).optional(),
});

const registerSchema = z.union([debugRegisterSchema, iosRegisterSchema, androidRegisterSchema]);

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

  const parsed = await readMobileJsonBody(request, registerSchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  // Fail fast before consuming challenges or inserting installations if token signing is misconfigured.
  if (Buffer.byteLength(process.env.MOBILE_APP_TOKEN_SECRET ?? "", "utf8") < MIN_SECRET_BYTES) {
    return mobileError(503, "mobile_token_not_configured");
  }

  // 1. Load and validate registered mobile client (applies to both debug and attested flows).
  const { data: client, error: clientError } = await admin
    .from("app_clients")
    .select("id, platform, bundle_id, apple_team_id, android_cert_sha256, enabled")
    .eq("id", body.clientId)
    .maybeSingle();

  if (clientError) return mobileError(500, "registration_failed");
  if (!client) return mobileError(400, "unknown_client");
  if (!client.enabled) return mobileError(403, "client_disabled");

  // 2. Simulator / CI debug flow (strictly disabled in production).
  if ("debugToken" in body) {
    if (!isValidDebugToken(body.debugToken)) {
      return mobileError(401, "invalid_debug_token");
    }

    const debugKeyId = `debug:${hashIdentifier(body.debugToken)}`;
    const platform = body.clientId === "noor-android" ? "android" : "ios";
    const nowIso = new Date().toISOString();

    const { data: existingDebug, error: lookupError } = await admin
      .from("app_installations")
      .select("id, revoked_at")
      .eq("client_id", body.clientId)
      .eq("key_id", debugKeyId)
      .maybeSingle();

    if (lookupError) return mobileError(500, "registration_failed");
    if (existingDebug?.revoked_at !== null && existingDebug?.revoked_at !== undefined) {
      return mobileError(401, "installation_revoked");
    }

    let installationId: string;
    if (existingDebug) {
      const { error: touchError } = await admin
        .from("app_installations")
        .update({
          app_version: body.appVersion ?? null,
          last_seen_at: nowIso,
        })
        .eq("id", existingDebug.id);
      if (touchError) return mobileError(500, "registration_failed");
      installationId = existingDebug.id as string;
    } else {
      const { data: inserted, error: insertError } = await admin
        .from("app_installations")
        .insert({
          client_id: body.clientId,
          platform,
          key_id: debugKeyId,
          environment: "debug",
          app_version: body.appVersion ?? null,
          last_seen_at: nowIso,
        })
        .select("id")
        .single();
      if (insertError || !inserted) {
        return mobileError(500, "registration_failed");
      }
      installationId = inserted.id as string;
    }

    try {
      const signed = signAppToken({
        installationId,
        clientId: body.clientId,
        environment: "debug",
      });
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

  // 3. Atomically consume the single-use challenge.
  const nowIso = new Date().toISOString();
  const { data: consumed } = await admin
    .from("attest_challenges")
    .update({ consumed_at: nowIso })
    .eq("nonce", body.challenge)
    .eq("client_id", body.clientId)
    .eq("purpose", "register")
    .is("consumed_at", null)
    .gt("expires_at", nowIso)
    .select("nonce")
    .maybeSingle();

  if (!consumed) {
    return mobileError(401, "invalid_or_expired_challenge");
  }

  // 4. Platform attestation verification.
  if ("attestation" in body) {
    const teamId = (client.apple_team_id as string | null) ?? "";
    if (!teamId) {
      return mobileError(503, "apple_team_id_not_configured");
    }

    const allowDev =
      process.env.NODE_ENV !== "production" || process.env.MOBILE_ALLOW_DEV_ATTEST === "true";

    const verified = verifyIosAttestation({
      attestationBase64: body.attestation,
      challenge: body.challenge,
      keyId: body.keyId,
      bundleIdentifier: client.bundle_id as string,
      teamIdentifier: teamId,
      allowDevelopmentEnvironment: allowDev,
    });

    if (!verified.ok) {
      return mobileError(401, "attestation_failed");
    }

    const { data: installation, error: insertError } = await admin
      .from("app_installations")
      .insert({
        client_id: body.clientId,
        platform: "ios",
        key_id: verified.keyId,
        public_key_pem: verified.publicKeyPem,
        sign_count: 0,
        environment: verified.environment,
        app_version: body.appVersion ?? null,
      })
      .select("id")
      .single();

    if (insertError || !installation) {
      if (insertError?.code === "23505") {
        return mobileError(409, "installation_already_registered");
      }
      return mobileError(500, "registration_failed");
    }

    try {
      const signed = signAppToken({
        installationId: installation.id as string,
        clientId: body.clientId,
        environment: verified.environment,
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

  const deviceKey = parseDeviceKey(body.publicKey);
  if (!deviceKey) return mobileError(401, "attestation_failed");

  const playResult = await verifyPlayIntegrity({
    integrityToken: body.integrityToken,
    expectedPackageName: client.bundle_id as string,
    expectedCertSha256: (client.android_cert_sha256 as string[]) ?? [],
    expectedNonce: registrationNonce(body.challenge, body.publicKey),
  });
  if (!playResult.ok) {
    return mobileError(playResult.error === "attestation_failed" ? 401 : 503, playResult.error);
  }

  const { data: installation, error: insertError } = await admin
    .from("app_installations")
    .insert({
      client_id: body.clientId,
      platform: "android",
      key_id: deviceKey.keyId,
      public_key_pem: deviceKey.pem,
      environment: "production",
      app_version: body.appVersion ?? null,
    })
    .select("id")
    .single();
  if (insertError || !installation) {
    if (insertError?.code === "23505") return mobileError(409, "installation_already_registered");
    return mobileError(500, "registration_failed");
  }

  try {
    const signed = signAppToken({
      installationId: installation.id as string,
      clientId: body.clientId,
      environment: "production",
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
