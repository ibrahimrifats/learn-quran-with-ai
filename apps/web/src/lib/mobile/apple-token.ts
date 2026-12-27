import { createSign } from "node:crypto";

import { z } from "zod";

import { IOS_BUNDLE_ID } from "@/lib/mobile/app-links";

const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_TOKEN_URL = `${APPLE_ISSUER}/auth/token`;
const APPLE_REVOKE_URL = `${APPLE_ISSUER}/auth/revoke`;
const CLIENT_SECRET_LIFETIME_SECONDS = 300;
const REQUEST_TIMEOUT_MS = 10_000;

const credentialsSchema = z.object({
  teamId: z.string().min(1),
  keyId: z.string().min(1),
  privateKey: z.string().min(1),
});

const tokenResponseSchema = z.object({
  refresh_token: z.string().min(1),
});

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

export interface RevokeAppleOptions {
  teamId?: string;
  keyId?: string;
  privateKey?: string;
  fetcher?: typeof fetch;
  nowMs?: number;
}

/**
 * Exchanges a one-time Sign in with Apple authorization code for a refresh
 * token and revokes it with Apple. Never throws and never logs secrets.
 */
export async function revokeAppleAuthorization(
  code: string,
  {
    teamId = process.env.APPLE_TEAM_ID,
    keyId = process.env.APPLE_SIGN_IN_KEY_ID,
    privateKey = process.env.APPLE_SIGN_IN_PRIVATE_KEY,
    fetcher = fetch,
    nowMs = Date.now(),
  }: RevokeAppleOptions = {},
): Promise<boolean> {
  if (!code) return false;

  try {
    const creds = credentialsSchema.parse({ teamId, keyId, privateKey });
    const normalizedKey = creds.privateKey.replace(/\\n/g, "\n");
    const issuedAt = Math.floor(nowMs / 1000);
    const unsigned = `${encode({ alg: "ES256", kid: creds.keyId })}.${encode({
      iss: creds.teamId,
      iat: issuedAt,
      exp: issuedAt + CLIENT_SECRET_LIFETIME_SECONDS,
      aud: APPLE_ISSUER,
      sub: IOS_BUNDLE_ID,
    })}`;
    // Apple requires IEEE P1363 (raw r||s) for ES256, not Node's default DER encoding.
    const signature = createSign("SHA256")
      .update(unsigned)
      .sign({ key: normalizedKey, dsaEncoding: "ieee-p1363" }, "base64url");
    const clientSecret = `${unsigned}.${signature}`;

    const tokenResponse = await fetcher(APPLE_TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        client_id: IOS_BUNDLE_ID,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!tokenResponse.ok) return false;

    const parsedToken = tokenResponseSchema.safeParse(await tokenResponse.json());
    if (!parsedToken.success) return false;

    const revokeResponse = await fetcher(APPLE_REVOKE_URL, {
      method: "POST",
      body: new URLSearchParams({
        client_id: IOS_BUNDLE_ID,
        client_secret: clientSecret,
        token: parsedToken.data.refresh_token,
        token_type_hint: "refresh_token",
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return revokeResponse.ok;
  } catch {
    // Never log the error: it can hold part of the private key or token.
    return false;
  }
}
