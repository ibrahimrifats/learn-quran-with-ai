import { createHash, createPublicKey, verify } from "node:crypto";

import { z } from "zod";

import { googleAccessToken } from "./google-access-token";

/**
 * Android's counterpart of App Attest (app-attest.ts).
 *
 * Registration: Google confirms, once per install, that this is our app from
 * the Play Store on a genuine device. The nonce Google signs also covers the
 * public key the app made in its Android Keystore, so that key is trusted too.
 * Refresh: the app signs a server challenge with that key. No call to Google,
 * whose daily quota an hourly refresh would use up.
 */

const SCOPE = "https://www.googleapis.com/auth/playintegrity";
const MAX_VERDICT_AGE_MS = 5 * 60 * 1000;

const verdictSchema = z.object({
  tokenPayloadExternal: z.object({
    requestDetails: z.object({
      requestPackageName: z.string(),
      nonce: z.string(),
      timestampMillis: z.coerce.number(),
    }),
    appIntegrity: z.object({
      appRecognitionVerdict: z.string(),
      certificateSha256Digest: z.array(z.string()).default([]),
    }),
    deviceIntegrity: z.object({ deviceRecognitionVerdict: z.array(z.string()).default([]) }).default({
      deviceRecognitionVerdict: [],
    }),
  }),
});

export interface VerifyPlayIntegrityInput {
  integrityToken: string;
  expectedPackageName: string;
  /** Lower-case hex, as stored in app_clients.android_cert_sha256. */
  expectedCertSha256: readonly string[];
  expectedNonce: string;
}

export type VerifyPlayIntegrityResult =
  | { ok: true }
  | { ok: false; error: "play_integrity_not_configured" | "play_integrity_unavailable" | "attestation_failed" };

const toHex = (base64: string) => Buffer.from(base64, "base64").toString("hex");
const sameNonce = (a: string, b: string) => a.replace(/=+$/, "") === b.replace(/=+$/, "");

/** What the app passes to Google as the nonce: it ties the challenge and the device key together. */
export function registrationNonce(challenge: string, publicKeyBase64: string): string {
  return createHash("sha256").update(`${challenge}.${publicKeyBase64}`).digest("base64url");
}

export async function verifyPlayIntegrity(
  input: VerifyPlayIntegrityInput,
  { getToken = googleAccessToken, fetcher = fetch, nowMs = Date.now() }: {
    getToken?: (scope: string) => Promise<string | null>;
    fetcher?: typeof fetch;
    nowMs?: number;
  } = {},
): Promise<VerifyPlayIntegrityResult> {
  if (input.expectedCertSha256.length === 0) return { ok: false, error: "play_integrity_not_configured" };
  const accessToken = await getToken(SCOPE);
  if (!accessToken) return { ok: false, error: "play_integrity_not_configured" };

  let body: unknown;
  try {
    const response = await fetcher(
      `https://playintegrity.googleapis.com/v1/${encodeURIComponent(input.expectedPackageName)}:decodeIntegrityToken`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ integrity_token: input.integrityToken }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    // 4xx: Google rejects this token. 5xx and 429: ask again later.
    if (!response.ok) {
      const retryable = response.status >= 500 || response.status === 429;
      return { ok: false, error: retryable ? "play_integrity_unavailable" : "attestation_failed" };
    }
    body = await response.json();
  } catch {
    return { ok: false, error: "play_integrity_unavailable" };
  }

  const parsed = verdictSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: "attestation_failed" };
  const { requestDetails, appIntegrity, deviceIntegrity } = parsed.data.tokenPayloadExternal;

  const trusted =
    requestDetails.requestPackageName === input.expectedPackageName &&
    sameNonce(requestDetails.nonce, input.expectedNonce) &&
    Math.abs(nowMs - requestDetails.timestampMillis) <= MAX_VERDICT_AGE_MS &&
    appIntegrity.appRecognitionVerdict === "PLAY_RECOGNIZED" &&
    appIntegrity.certificateSha256Digest.some((digest) => input.expectedCertSha256.includes(toHex(digest))) &&
    deviceIntegrity.deviceRecognitionVerdict.includes("MEETS_DEVICE_INTEGRITY");

  return trusted ? { ok: true } : { ok: false, error: "attestation_failed" };
}

/** The Keystore public key as PEM, or null unless it is a P-256 key. */
export function parseDeviceKey(publicKeyBase64: string): { keyId: string; pem: string } | null {
  try {
    const der = Buffer.from(publicKeyBase64, "base64");
    const key = createPublicKey({ key: der, format: "der", type: "spki" });
    if (key.asymmetricKeyType !== "ec" || key.asymmetricKeyDetails?.namedCurve !== "prime256v1") return null;
    return {
      keyId: createHash("sha256").update(der).digest("base64"),
      pem: key.export({ format: "pem", type: "spki" }).toString(),
    };
  } catch {
    return null;
  }
}

/** Checks SHA256withECDSA over the challenge. The challenge works once, so a copied signature is useless. */
export function verifyDeviceSignature(publicKeyPem: string, challenge: string, signatureBase64: string): boolean {
  try {
    return verify("sha256", Buffer.from(challenge, "utf8"), publicKeyPem, Buffer.from(signatureBase64, "base64"));
  } catch {
    return false;
  }
}
