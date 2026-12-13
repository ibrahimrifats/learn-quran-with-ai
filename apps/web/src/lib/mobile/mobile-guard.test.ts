import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { signAppToken } from "./app-token";
import {
  APP_TOKEN_HEADER,
  guardMobileRequest,
  isValidDebugToken,
  readMobileJsonBody,
  type MobileGuardDeps,
} from "./mobile-guard";

const TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";

function makeDeps(overrides: Partial<MobileGuardDeps> = {}): MobileGuardDeps {
  return {
    tokenSecret: TEST_SECRET,
    nodeEnv: "test",
    debugTokensEnv: "",
    lookupInstallation: vi.fn(async (id: string) => ({
      id,
      clientId: "noor-ios",
      revokedAt: null,
      clientEnabled: true,
      rateTier: "standard" as const,
    })),
    verifyUserJwt: vi.fn(async (jwt: string) =>
      jwt === "valid-user-jwt" ? { userId: "user-123" } : null,
    ),
    consumeRateLimit: vi.fn(async () => ({
      allowed: true,
      remaining: 10,
      retryAfter: 0,
    })),
    ...overrides,
  };
}

function makeRequest(headers: Record<string, string> = {}, body?: string): Request {
  return new Request("https://learnquranwithai.org/api/mobile/v1/me/profile", {
    method: body ? "POST" : "GET",
    headers: { "x-real-ip": "203.0.113.10", ...headers },
    body,
  });
}

describe("mobile-guard", () => {
  it("rejects missing app token with 401 and no-store", async () => {
    const outcome = await guardMobileRequest(makeRequest(), {
      group: "sync",
      deps: makeDeps(),
    });

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.response.status).toBe(401);
      expect(outcome.response.headers.get("cache-control")).toBe("private, no-store");
      expect(await outcome.response.json()).toEqual({ error: "missing_app_token" });
    }
  });

  it("allows valid app token and required user JWT", async () => {
    const { token } = signAppToken(
      { installationId: "inst-1", clientId: "noor-ios", environment: "production" },
      { secret: TEST_SECRET },
    );

    const outcome = await guardMobileRequest(
      makeRequest({
        [APP_TOKEN_HEADER]: token,
        authorization: "Bearer valid-user-jwt",
      }),
      { group: "sync", userAuth: "required", deps: makeDeps() },
    );

    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.context.installationId).toBe("inst-1");
      expect(outcome.context.clientId).toBe("noor-ios");
      expect(outcome.context.userId).toBe("user-123");
    }
  });

  it("rejects revoked installations with 401", async () => {
    const { token } = signAppToken(
      { installationId: "inst-revoked", clientId: "noor-ios", environment: "production" },
      { secret: TEST_SECRET },
    );

    const outcome = await guardMobileRequest(makeRequest({ [APP_TOKEN_HEADER]: token }), {
      group: "read",
      deps: makeDeps({
        lookupInstallation: async (id) => ({
          id,
          clientId: "noor-ios",
          revokedAt: "2026-12-13T00:00:00Z",
          clientEnabled: true,
          rateTier: "standard",
        }),
      }),
    });

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.response.status).toBe(401);
      expect(await outcome.response.json()).toEqual({ error: "installation_revoked" });
    }
  });

  it("rejects disabled clients with 403", async () => {
    const { token } = signAppToken(
      { installationId: "inst-android", clientId: "noor-android", environment: "production" },
      { secret: TEST_SECRET },
    );

    const outcome = await guardMobileRequest(makeRequest({ [APP_TOKEN_HEADER]: token }), {
      group: "read",
      deps: makeDeps({
        lookupInstallation: async (id) => ({
          id,
          clientId: "noor-android",
          revokedAt: null,
          clientEnabled: false,
          rateTier: "standard",
        }),
      }),
    });

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.response.status).toBe(403);
      expect(await outcome.response.json()).toEqual({ error: "client_disabled" });
    }
  });

  it("returns 429 with Retry-After when rate limited", async () => {
    const { token } = signAppToken(
      { installationId: "inst-1", clientId: "noor-ios", environment: "production" },
      { secret: TEST_SECRET },
    );

    const outcome = await guardMobileRequest(makeRequest({ [APP_TOKEN_HEADER]: token }), {
      group: "sync",
      deps: makeDeps({
        consumeRateLimit: async (key) =>
          key.startsWith("inst:")
            ? { allowed: false, remaining: 0, retryAfter: 45 }
            : { allowed: true, remaining: 5, retryAfter: 0 },
      }),
    });

    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.response.status).toBe(429);
      expect(outcome.response.headers.get("retry-after")).toBe("45");
    }
  });

  it("accepts MOBILE_DEBUG_TOKENS in non-production and rejects them in production", async () => {
    const debugToken = "debug-token-for-ios-simulator-123456";

    expect(
      isValidDebugToken(debugToken, { debugTokensEnv: debugToken, nodeEnv: "development" }),
    ).toBe(true);
    expect(
      isValidDebugToken(debugToken, { debugTokensEnv: debugToken, nodeEnv: "production" }),
    ).toBe(false);

    const devOutcome = await guardMobileRequest(makeRequest({ [APP_TOKEN_HEADER]: debugToken }), {
      group: "read",
      deps: makeDeps({ debugTokensEnv: debugToken, nodeEnv: "development" }),
    });
    expect(devOutcome.ok).toBe(true);

    const prodOutcome = await guardMobileRequest(
      makeRequest({ [APP_TOKEN_HEADER]: debugToken }),
      {
        group: "read",
        deps: makeDeps({ debugTokensEnv: debugToken, nodeEnv: "production" }),
      },
    );
    expect(prodOutcome.ok).toBe(false);
    if (!prodOutcome.ok) expect(prodOutcome.response.status).toBe(401);
  });

  it("rejects signed debug-environment JWTs in production", async () => {
    const { token } = signAppToken(
      { installationId: "inst-debug", clientId: "noor-ios", environment: "debug" },
      { secret: TEST_SECRET },
    );

    const prodOutcome = await guardMobileRequest(makeRequest({ [APP_TOKEN_HEADER]: token }), {
      group: "read",
      deps: makeDeps({ nodeEnv: "production" }),
    });
    expect(prodOutcome.ok).toBe(false);
    if (!prodOutcome.ok) {
      expect(prodOutcome.response.status).toBe(401);
      expect(await prodOutcome.response.json()).toEqual({ error: "invalid_app_token" });
    }
  });

  it("rejects missing or invalid user JWT when userAuth is required", async () => {
    const { token } = signAppToken(
      { installationId: "inst-1", clientId: "noor-ios", environment: "production" },
      { secret: TEST_SECRET },
    );

    const missing = await guardMobileRequest(makeRequest({ [APP_TOKEN_HEADER]: token }), {
      group: "sync",
      userAuth: "required",
      deps: makeDeps(),
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.response.status).toBe(401);

    const invalid = await guardMobileRequest(
      makeRequest({ [APP_TOKEN_HEADER]: token, authorization: "Bearer bad-jwt" }),
      { group: "sync", userAuth: "required", deps: makeDeps() },
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.response.status).toBe(401);
  });

  it("ignores spoofed CF-Connecting-IP and X-Forwarded-For when building the IP rate-limit key", async () => {
    const { token } = signAppToken(
      { installationId: "inst-1", clientId: "noor-ios", environment: "production" },
      { secret: TEST_SECRET },
    );

    const seenKeys: string[] = [];
    const deps = makeDeps({
      consumeRateLimit: async (key) => {
        if (key.startsWith("ip:")) seenKeys.push(key);
        return { allowed: true, remaining: 10, retryAfter: 0 };
      },
    });

    await guardMobileRequest(
      makeRequest({
        [APP_TOKEN_HEADER]: token,
        "x-real-ip": "198.51.100.7",
        "cf-connecting-ip": "1.1.1.1",
        "x-forwarded-for": "2.2.2.2, 3.3.3.3",
      }),
      { group: "read", deps },
    );

    await guardMobileRequest(
      makeRequest({
        [APP_TOKEN_HEADER]: token,
        "x-real-ip": "198.51.100.7",
        "cf-connecting-ip": "9.9.9.9",
        "x-forwarded-for": "8.8.8.8",
      }),
      { group: "read", deps },
    );

    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });

  it("enforces 64 KB body cap and zod validation in readMobileJsonBody", async () => {
    const schema = z.object({ name: z.string() });

    const ok = await readMobileJsonBody(makeRequest({}, JSON.stringify({ name: "Noor" })), schema);
    expect(ok).toEqual({ ok: true, data: { name: "Noor" } });

    const tooBig = await readMobileJsonBody(
      makeRequest({}, JSON.stringify({ name: "a".repeat(70_000) })),
      schema,
    );
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.response.status).toBe(413);

    const invalid = await readMobileJsonBody(makeRequest({}, JSON.stringify({ name: 123 })), schema);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.response.status).toBe(400);
  });
});
