import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Short-lived HS256 JWT issued after a mobile installation passes App Attest
 * (iOS) or Play Integrity (Android). Sent on every /api/mobile/v1/* request
 * as `X-Noor-App-Token`.
 *
 * Answers "is this the genuine Noor app on a real device?", separate from the
 * Supabase user JWT (`Authorization: Bearer`) which answers "who is the reader?".
 */

export const APP_TOKEN_ISSUER = "noor-mobile";
export const APP_TOKEN_TTL_SECONDS = 3600; // 1 hour
export const MIN_SECRET_BYTES = 32;

export type AppTokenEnvironment = "production" | "development" | "debug";

export interface AppTokenClaims {
  installationId: string;
  clientId: string;
  environment: AppTokenEnvironment;
}

export interface AppTokenPayload extends AppTokenClaims {
  iss: typeof APP_TOKEN_ISSUER;
  sub: string;
  cid: string;
  env: AppTokenEnvironment;
  iat: number;
  exp: number;
}

export interface SignedAppToken {
  token: string;
  expiresAt: string;
  expiresIn: number;
}

export type VerifyAppTokenResult =
  | { ok: true; payload: AppTokenPayload }
  | {
      ok: false;
      reason:
        | "missing_secret"
        | "malformed"
        | "invalid_algorithm"
        | "invalid_signature"
        | "expired"
        | "invalid_claims";
    };

export interface TokenOptions {
  secret?: string;
  nowSeconds?: number;
  ttlSeconds?: number;
}

const VALID_ENVIRONMENTS = new Set<AppTokenEnvironment>(["production", "development", "debug"]);

function getSecret(override?: string): string | null {
  const secret = override ?? process.env.MOBILE_APP_TOKEN_SECRET ?? "";
  if (Buffer.byteLength(secret, "utf8") < MIN_SECRET_BYTES) return null;
  return secret;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecodeJson(segment: string): unknown {
  const decoded = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(decoded);
}

function signHmacSha256(signingInput: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(signingInput).digest();
}

export function signAppToken(claims: AppTokenClaims, options: TokenOptions = {}): SignedAppToken {
  const secret = getSecret(options.secret);
  if (!secret) {
    throw new Error(
      `MOBILE_APP_TOKEN_SECRET must be set and at least ${MIN_SECRET_BYTES} bytes long`,
    );
  }

  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ttl = options.ttlSeconds ?? APP_TOKEN_TTL_SECONDS;

  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadObj = {
    iss: APP_TOKEN_ISSUER,
    sub: claims.installationId,
    cid: claims.clientId,
    env: claims.environment,
    iat: now,
    exp: now + ttl,
  };
  const payload = base64UrlEncode(JSON.stringify(payloadObj));
  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(signHmacSha256(signingInput, secret));

  return {
    token: `${signingInput}.${signature}`,
    expiresAt: new Date((now + ttl) * 1000).toISOString(),
    expiresIn: ttl,
  };
}

export function verifyAppToken(token: string, options: TokenOptions = {}): VerifyAppTokenResult {
  const secret = getSecret(options.secret);
  if (!secret) return { ok: false, reason: "missing_secret" };

  if (typeof token !== "string" || token.length === 0 || token.length > 4096) {
    return { ok: false, reason: "malformed" };
  }

  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed" };

  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) {
    return { ok: false, reason: "malformed" };
  }

  let header: unknown;
  try {
    header = base64UrlDecodeJson(headerPart);
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (
    typeof header !== "object" ||
    header === null ||
    (header as Record<string, unknown>).alg !== "HS256" ||
    (header as Record<string, unknown>).typ !== "JWT"
  ) {
    return { ok: false, reason: "invalid_algorithm" };
  }

  const expectedSig = signHmacSha256(`${headerPart}.${payloadPart}`, secret);
  const actualSig = Buffer.from(signaturePart, "base64url");
  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return { ok: false, reason: "invalid_signature" };
  }

  let raw: unknown;
  try {
    raw = base64UrlDecodeJson(payloadPart);
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (typeof raw !== "object" || raw === null) {
    return { ok: false, reason: "invalid_claims" };
  }

  const record = raw as Record<string, unknown>;
  const { iss, sub, cid, env, iat, exp } = record;

  if (
    iss !== APP_TOKEN_ISSUER ||
    typeof sub !== "string" ||
    sub.length === 0 ||
    typeof cid !== "string" ||
    cid.length === 0 ||
    typeof env !== "string" ||
    !VALID_ENVIRONMENTS.has(env as AppTokenEnvironment) ||
    typeof iat !== "number" ||
    !Number.isFinite(iat) ||
    typeof exp !== "number" ||
    !Number.isFinite(exp)
  ) {
    return { ok: false, reason: "invalid_claims" };
  }

  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (exp <= now) {
    return { ok: false, reason: "expired" };
  }

  const environment = env as AppTokenEnvironment;
  return {
    ok: true,
    payload: {
      iss: APP_TOKEN_ISSUER,
      sub,
      cid,
      env: environment,
      iat,
      exp,
      installationId: sub,
      clientId: cid,
      environment,
    },
  };
}
