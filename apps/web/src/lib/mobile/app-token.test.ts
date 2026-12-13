import { describe, expect, it } from "vitest";

import {
  APP_TOKEN_ISSUER,
  APP_TOKEN_TTL_SECONDS,
  signAppToken,
  verifyAppToken,
} from "./app-token";

const TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";

describe("app-token", () => {
  it("signs and verifies a 1-hour HS256 token", () => {
    const now = 1_760_000_000;
    const signed = signAppToken(
      {
        installationId: "11111111-2222-4333-8444-555555555555",
        clientId: "noor-ios",
        environment: "production",
      },
      { secret: TEST_SECRET, nowSeconds: now },
    );

    expect(signed.expiresIn).toBe(APP_TOKEN_TTL_SECONDS);
    expect(signed.expiresAt).toBe(new Date((now + 3600) * 1000).toISOString());

    const result = verifyAppToken(signed.token, {
      secret: TEST_SECRET,
      nowSeconds: now + 100,
    });
    expect(result).toEqual({
      ok: true,
      payload: {
        iss: APP_TOKEN_ISSUER,
        sub: "11111111-2222-4333-8444-555555555555",
        cid: "noor-ios",
        env: "production",
        iat: now,
        exp: now + 3600,
        installationId: "11111111-2222-4333-8444-555555555555",
        clientId: "noor-ios",
        environment: "production",
      },
    });
  });

  it("rejects expired tokens", () => {
    const now = 1_760_000_000;
    const signed = signAppToken(
      {
        installationId: "inst-1",
        clientId: "noor-ios",
        environment: "development",
      },
      { secret: TEST_SECRET, nowSeconds: now },
    );

    expect(
      verifyAppToken(signed.token, { secret: TEST_SECRET, nowSeconds: now + 3600 }),
    ).toEqual({ ok: false, reason: "expired" });
  });

  it("rejects tampered payloads and wrong secrets", () => {
    const now = 1_760_000_000;
    const signed = signAppToken(
      {
        installationId: "inst-1",
        clientId: "noor-ios",
        environment: "production",
      },
      { secret: TEST_SECRET, nowSeconds: now },
    );

    const [header, , sig] = signed.token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        iss: APP_TOKEN_ISSUER,
        sub: "inst-other",
        cid: "noor-ios",
        env: "production",
        iat: now,
        exp: now + 3600,
      }),
    ).toString("base64url");

    expect(
      verifyAppToken(`${header}.${tamperedPayload}.${sig}`, {
        secret: TEST_SECRET,
        nowSeconds: now + 10,
      }),
    ).toEqual({ ok: false, reason: "invalid_signature" });

    expect(
      verifyAppToken(signed.token, {
        secret: "ffffffffffffffffffffffffffffffffffffffffffffffff",
        nowSeconds: now + 10,
      }),
    ).toEqual({ ok: false, reason: "invalid_signature" });
  });

  it("rejects alg=none and non-HS256 headers", () => {
    const noneHeader = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString(
      "base64url",
    );
    const payload = Buffer.from(
      JSON.stringify({
        iss: APP_TOKEN_ISSUER,
        sub: "inst-1",
        cid: "noor-ios",
        env: "production",
        iat: 100,
        exp: 200,
      }),
    ).toString("base64url");

    expect(
      verifyAppToken(`${noneHeader}.${payload}.sig`, {
        secret: TEST_SECRET,
        nowSeconds: 150,
      }),
    ).toEqual({ ok: false, reason: "invalid_algorithm" });
  });

  it("rejects weak or missing secrets", () => {
    expect(() =>
      signAppToken(
        { installationId: "inst-1", clientId: "noor-ios", environment: "production" },
        { secret: "too-short" },
      ),
    ).toThrow(/at least 32 bytes/);

    expect(verifyAppToken("a.b.c", { secret: "short" })).toEqual({
      ok: false,
      reason: "missing_secret",
    });
  });

  it("rejects malformed tokens", () => {
    expect(verifyAppToken("", { secret: TEST_SECRET })).toEqual({
      ok: false,
      reason: "malformed",
    });
    expect(verifyAppToken("not-a-jwt", { secret: TEST_SECRET })).toEqual({
      ok: false,
      reason: "malformed",
    });
  });
});
