import { createSign } from "node:crypto";

import { z } from "zod";

/** The parts of a Google service account key file this needs. */
const credentialsSchema = z.object({ client_email: z.string().min(1), private_key: z.string().min(1) });

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const LIFETIME_SECONDS = 3600;
/** Renewed a little early, so a token never expires on its way to Google. */
const RENEW_BEFORE_MS = 5 * 60 * 1000;

let cached: { token: string; scope: string; expiresAt: number } | null = null;

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/**
 * An access token for a Google API, from a service account key (OAuth 2.0
 * JWT bearer grant, RFC 7523). Null when the key is missing or refused.
 */
export async function googleAccessToken(
  scope: string,
  { credentialsJson = process.env.GOOGLE_PLAY_INTEGRITY_CREDENTIALS, fetcher = fetch, nowMs = Date.now() } = {},
): Promise<string | null> {
  if (cached?.scope === scope && cached.expiresAt - RENEW_BEFORE_MS > nowMs) return cached.token;

  try {
    const { client_email, private_key } = credentialsSchema.parse(JSON.parse(credentialsJson ?? ""));
    const issuedAt = Math.floor(nowMs / 1000);
    const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
      iss: client_email,
      scope,
      aud: TOKEN_URL,
      iat: issuedAt,
      exp: issuedAt + LIFETIME_SECONDS,
    })}`;
    const signature = createSign("RSA-SHA256").update(unsigned).sign(private_key, "base64url");

    const response = await fetcher(TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: `${unsigned}.${signature}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const { access_token } = (await response.json()) as { access_token?: string };
    if (!access_token) return null;

    cached = { token: access_token, scope, expiresAt: nowMs + LIFETIME_SECONDS * 1000 };
    return access_token;
  } catch {
    // Never log the error: it can hold part of the private key.
    return null;
  }
}
