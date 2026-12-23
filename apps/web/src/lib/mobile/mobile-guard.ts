import { createHash, timingSafeEqual } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { z } from "zod";

import {
  verifyAppToken,
  type AppTokenEnvironment,
} from "./app-token";

/**
 * Request guard for /api/mobile/v1/* routes.
 *
 * Enforces:
 *  1. App token (`X-Noor-App-Token`, HS256) or dev-only `MOBILE_DEBUG_TOKENS`
 *  2. Installation revocation and client enabled status
 *  3. Optional or required Supabase user JWT (`Authorization: Bearer`)
 *  4. Fixed-window rate limits per IP, installation, and user (429 + Retry-After)
 */

export const APP_TOKEN_HEADER = "x-noor-app-token";
export const MAX_MOBILE_BODY_BYTES = 64 * 1024; // 64 KB

export type RateTier = "standard" | "strict" | "relaxed";
export type RateBucketGroup = "attest" | "read" | "sync" | "feedback" | "delete" | "invite";

export interface RateLimitSpec {
  windowSeconds: number;
  ip: number;
  installation?: number;
  user?: number;
}

export const BASE_RATE_LIMITS: Record<RateBucketGroup, RateLimitSpec> = {
  attest: { windowSeconds: 900, ip: 20 },
  read: { windowSeconds: 60, ip: 120, installation: 60, user: 60 },
  sync: { windowSeconds: 60, ip: 60, installation: 30, user: 30 },
  feedback: { windowSeconds: 3600, ip: 10, installation: 5, user: 5 },
  delete: { windowSeconds: 3600, ip: 5, installation: 3, user: 3 },
  // Low per phone, so codes cannot be guessed; higher per IP, because carriers share addresses.
  invite: { windowSeconds: 3600, ip: 120, installation: 20, user: 20 },
};

const TIER_MULTIPLIER: Record<RateTier, number> = {
  strict: 0.5,
  standard: 1,
  relaxed: 2,
};

export interface InstallationRecord {
  id: string;
  clientId: string;
  revokedAt: string | null;
  clientEnabled: boolean;
  rateTier: RateTier;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}

export interface MobileGuardDeps {
  lookupInstallation: (installationId: string) => Promise<InstallationRecord | null>;
  verifyUserJwt: (jwt: string) => Promise<{ userId: string } | null>;
  consumeRateLimit: (
    key: string,
    limit: number,
    windowSeconds: number,
  ) => Promise<RateLimitResult>;
  tokenSecret?: string;
  debugTokensEnv?: string;
  nodeEnv?: string;
}

export interface MobileGuardOptions {
  group: RateBucketGroup;
  requireAppToken?: boolean;
  userAuth?: "none" | "optional" | "required";
  deps: MobileGuardDeps;
}

export interface MobileContext {
  ipHash: string;
  installationId: string | null;
  clientId: string | null;
  environment: AppTokenEnvironment | null;
  rateTier: RateTier;
  userId: string | null;
  userJwt: string | null;
}

export type MobileGuardOutcome =
  | { ok: true; context: MobileContext }
  | { ok: false; response: NextResponse };

export function mobileJson<T>(
  body: T,
  status = 200,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...extraHeaders,
    },
  });
}

export function mobileError(
  status: number,
  error: string,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return mobileJson({ error }, status, extraHeaders);
}

/**
 * Checks whether `candidate` matches a comma-separated token in
 * `MOBILE_DEBUG_TOKENS`. Always returns false in production.
 */
export function isValidDebugToken(
  candidate: string,
  options: { debugTokensEnv?: string; nodeEnv?: string } = {},
): boolean {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  if (nodeEnv === "production") return false;

  const raw = options.debugTokensEnv ?? process.env.MOBILE_DEBUG_TOKENS ?? "";
  const allowed = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 16);
  if (allowed.length === 0 || candidate.length < 16) return false;

  const candidateBuf = Buffer.from(candidate, "utf8");
  for (const token of allowed) {
    const tokenBuf = Buffer.from(token, "utf8");
    if (tokenBuf.length === candidateBuf.length && timingSafeEqual(candidateBuf, tokenBuf)) {
      return true;
    }
  }
  return false;
}

/**
 * Reads the client IP set by nginx (`proxy_set_header X-Real-IP $remote_addr`).
 * Ignores client-spoofable headers (`CF-Connecting-IP`, `X-Forwarded-For`);
 * when Cloudflare sits in front of nginx, nginx's `ngx_http_realip_module`
 * rewrites `$remote_addr` from trusted Cloudflare IP ranges before forwarding.
 */
export function extractClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

export function hashIdentifier(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function scaledLimit(base: number, tier: RateTier): number {
  return Math.max(1, Math.floor(base * TIER_MULTIPLIER[tier]));
}

function extractBearerToken(headers: Headers): string | null {
  const auth = headers.get("authorization");
  if (!auth) return null;
  const match = /^Bearer\s+(.+)$/i.exec(auth.trim());
  return match?.[1]?.trim() || null;
}

export function createSupabaseMobileDeps(admin: SupabaseClient): MobileGuardDeps {
  return {
    async lookupInstallation(installationId: string) {
      const { data, error } = await admin
        .from("app_installations")
        .select("id, client_id, revoked_at, app_clients(enabled, rate_tier)")
        .eq("id", installationId)
        .maybeSingle();

      if (error || !data) return null;
      const client = Array.isArray(data.app_clients)
        ? data.app_clients[0]
        : (data.app_clients as { enabled: boolean; rate_tier: RateTier } | null);
      if (!client) return null;

      return {
        id: data.id as string,
        clientId: data.client_id as string,
        revokedAt: (data.revoked_at as string | null) ?? null,
        clientEnabled: Boolean(client.enabled),
        rateTier: (client.rate_tier as RateTier) ?? "standard",
      };
    },

    async verifyUserJwt(jwt: string) {
      const { data, error } = await admin.auth.getUser(jwt);
      if (error || !data.user) return null;
      return { userId: data.user.id };
    },

    async consumeRateLimit(key: string, limit: number, windowSeconds: number) {
      const { data, error } = await admin.rpc("consume_rate_limit", {
        p_key: key,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });

      if (error) {
        throw new Error(`rate_limit_rpc_failed: ${error.message}`);
      }

      const row = Array.isArray(data) ? data[0] : data;
      return {
        allowed: Boolean(row?.allowed),
        remaining: Number(row?.remaining ?? 0),
        retryAfter: Number(row?.retry_after ?? 0),
      };
    },
  };
}

export async function guardMobileRequest(
  request: Request,
  options: MobileGuardOptions,
): Promise<MobileGuardOutcome> {
  const requireAppToken = options.requireAppToken ?? true;
  const userAuth = options.userAuth ?? "none";
  const { deps } = options;

  const ipHash = hashIdentifier(extractClientIp(request.headers));
  const spec = BASE_RATE_LIMITS[options.group];

  // 1. IP rate limit runs first to shed unauthenticated floods cheaply.
  let ipLimit: RateLimitResult;
  try {
    ipLimit = await deps.consumeRateLimit(
      `ip:${ipHash}:${options.group}`,
      spec.ip,
      spec.windowSeconds,
    );
  } catch {
    return { ok: false, response: mobileError(503, "rate_limit_unavailable") };
  }

  if (!ipLimit.allowed) {
    const retryAfter = String(Math.min(3600, Math.max(1, ipLimit.retryAfter)));
    return {
      ok: false,
      response: mobileError(429, "rate_limited", { "Retry-After": retryAfter }),
    };
  }

  // 2. App token verification + revocation check.
  let installationId: string | null = null;
  let clientId: string | null = null;
  let environment: AppTokenEnvironment | null = null;
  let rateTier: RateTier = "standard";

  if (requireAppToken) {
    const rawToken = request.headers.get(APP_TOKEN_HEADER)?.trim() ?? "";
    if (!rawToken) {
      return { ok: false, response: mobileError(401, "missing_app_token") };
    }

    const verified = verifyAppToken(rawToken, { secret: deps.tokenSecret });
    if (verified.ok) {
      const nodeEnv = deps.nodeEnv ?? process.env.NODE_ENV;
      if (nodeEnv === "production" && verified.payload.environment === "debug") {
        return { ok: false, response: mobileError(401, "invalid_app_token") };
      }
      const installation = await deps.lookupInstallation(verified.payload.installationId);
      if (!installation || installation.revokedAt !== null) {
        return { ok: false, response: mobileError(401, "installation_revoked") };
      }
      if (!installation.clientEnabled) {
        return { ok: false, response: mobileError(403, "client_disabled") };
      }
      installationId = installation.id;
      clientId = installation.clientId;
      environment = verified.payload.environment;
      rateTier = installation.rateTier;
    } else if (
      isValidDebugToken(rawToken, {
        debugTokensEnv: deps.debugTokensEnv,
        nodeEnv: deps.nodeEnv,
      })
    ) {
      installationId = `debug:${hashIdentifier(rawToken)}`;
      clientId = "noor-ios";
      environment = "debug";
      rateTier = "standard";
    } else {
      return { ok: false, response: mobileError(401, "invalid_app_token") };
    }
  }

  // 3. Per-installation rate limit.
  if (installationId && spec.installation) {
    let instLimit: RateLimitResult;
    try {
      instLimit = await deps.consumeRateLimit(
        `inst:${installationId}:${options.group}`,
        scaledLimit(spec.installation, rateTier),
        spec.windowSeconds,
      );
    } catch {
      return { ok: false, response: mobileError(503, "rate_limit_unavailable") };
    }
    if (!instLimit.allowed) {
      const retryAfter = String(Math.min(3600, Math.max(1, instLimit.retryAfter)));
      return {
        ok: false,
        response: mobileError(429, "rate_limited", { "Retry-After": retryAfter }),
      };
    }
  }

  // 4. Optional or required user JWT.
  let userId: string | null = null;
  let userJwt: string | null = null;
  const bearer = extractBearerToken(request.headers);

  if (userAuth === "required" || (userAuth === "optional" && bearer !== null)) {
    if (!bearer) {
      return { ok: false, response: mobileError(401, "missing_user_token") };
    }
    const verifiedUser = await deps.verifyUserJwt(bearer);
    if (!verifiedUser) {
      return { ok: false, response: mobileError(401, "invalid_user_token") };
    }
    userId = verifiedUser.userId;
    userJwt = bearer;
  }

  // 5. Per-user rate limit.
  if (userId && spec.user) {
    let userLimit: RateLimitResult;
    try {
      userLimit = await deps.consumeRateLimit(
        `user:${userId}:${options.group}`,
        scaledLimit(spec.user, rateTier),
        spec.windowSeconds,
      );
    } catch {
      return { ok: false, response: mobileError(503, "rate_limit_unavailable") };
    }
    if (!userLimit.allowed) {
      const retryAfter = String(Math.min(3600, Math.max(1, userLimit.retryAfter)));
      return {
        ok: false,
        response: mobileError(429, "rate_limited", { "Retry-After": retryAfter }),
      };
    }
  }

  return {
    ok: true,
    context: {
      ipHash,
      installationId,
      clientId,
      environment,
      rateTier,
      userId,
      userJwt,
    },
  };
}

export async function readMobileJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  maxBytes = MAX_MOBILE_BODY_BYTES,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, response: mobileError(413, "payload_too_large") };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, response: mobileError(400, "invalid_body") };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return { ok: false, response: mobileError(413, "payload_too_large") };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, response: mobileError(400, "invalid_json") };
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    return { ok: false, response: mobileError(400, "validation_error") };
  }

  return { ok: true, data: result.data };
}
