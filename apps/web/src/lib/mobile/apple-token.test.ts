import { createVerify, generateKeyPairSync } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { IOS_BUNDLE_ID } from "@/lib/mobile/app-links";
import { revokeAppleAuthorization } from "@/lib/mobile/apple-token";

const { privateKey, publicKey } = generateKeyPairSync("ec", {
  namedCurve: "prime256v1",
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

const TEAM_ID = "AB12CD34EF";
const KEY_ID = "KEY1234567";
const NOW_MS = 1_750_000_000_000;

function decodeBase64UrlJson(segment: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(segment, "base64url").toString("utf8")) as Record<string, unknown>;
}

describe("revokeAppleAuthorization", () => {
  it("signs an ES256 client secret, exchanges the code, and revokes the refresh token", async () => {
    const calls: Array<{ url: string; method?: string; params: URLSearchParams }> = [];
    const fetcher: typeof fetch = vi.fn(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const params =
        init?.body instanceof URLSearchParams
          ? init.body
          : new URLSearchParams(String(init?.body ?? ""));
      calls.push({ url, method: init?.method, params });

      if (url === "https://appleid.apple.com/auth/token") {
        return new Response(JSON.stringify({ refresh_token: "rt_apple_123" }), { status: 200 });
      }
      return new Response(null, { status: 200 });
    });

    const escapedKey = privateKey.replace(/\n/g, "\\n");
    const ok = await revokeAppleAuthorization("auth_code_xyz", {
      teamId: TEAM_ID,
      keyId: KEY_ID,
      privateKey: escapedKey,
      fetcher,
      nowMs: NOW_MS,
    });

    expect(ok).toBe(true);
    expect(calls).toHaveLength(2);

    const [tokenCall, revokeCall] = calls;
    expect(tokenCall.url).toBe("https://appleid.apple.com/auth/token");
    expect(tokenCall.method).toBe("POST");
    expect(tokenCall.params.get("client_id")).toBe(IOS_BUNDLE_ID);
    expect(tokenCall.params.get("code")).toBe("auth_code_xyz");
    expect(tokenCall.params.get("grant_type")).toBe("authorization_code");

    const clientSecret = tokenCall.params.get("client_secret");
    expect(clientSecret).toBeTruthy();

    const [headerB64, payloadB64, signatureB64] = clientSecret!.split(".");
    expect(decodeBase64UrlJson(headerB64)).toEqual({ alg: "ES256", kid: KEY_ID });
    expect(decodeBase64UrlJson(payloadB64)).toEqual({
      iss: TEAM_ID,
      iat: Math.floor(NOW_MS / 1000),
      exp: Math.floor(NOW_MS / 1000) + 300,
      aud: "https://appleid.apple.com",
      sub: IOS_BUNDLE_ID,
    });

    const verified = createVerify("SHA256")
      .update(`${headerB64}.${payloadB64}`)
      .verify({ key: publicKey, dsaEncoding: "ieee-p1363" }, signatureB64, "base64url");
    expect(verified).toBe(true);

    expect(revokeCall.url).toBe("https://appleid.apple.com/auth/revoke");
    expect(revokeCall.method).toBe("POST");
    expect(revokeCall.params.get("client_id")).toBe(IOS_BUNDLE_ID);
    expect(revokeCall.params.get("client_secret")).toBe(clientSecret);
    expect(revokeCall.params.get("token")).toBe("rt_apple_123");
    expect(revokeCall.params.get("token_type_hint")).toBe("refresh_token");
  });

  it("returns false without calling Apple when credentials are missing", async () => {
    const fetcher = vi.fn();

    expect(
      await revokeAppleAuthorization("code", {
        teamId: "",
        keyId: KEY_ID,
        privateKey,
        fetcher,
      }),
    ).toBe(false);
    expect(
      await revokeAppleAuthorization("code", {
        teamId: TEAM_ID,
        keyId: "",
        privateKey,
        fetcher,
      }),
    ).toBe(false);
    expect(
      await revokeAppleAuthorization("code", {
        teamId: TEAM_ID,
        keyId: KEY_ID,
        privateKey: "",
        fetcher,
      }),
    ).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("returns false and skips revoke when Apple refuses the authorization code", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 }));

    const ok = await revokeAppleAuthorization("bad_code", {
      teamId: TEAM_ID,
      keyId: KEY_ID,
      privateKey,
      fetcher,
      nowMs: NOW_MS,
    });

    expect(ok).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("returns false when Apple refuses the revoke request", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ refresh_token: "rt_apple_123" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 400 }));

    const ok = await revokeAppleAuthorization("good_code", {
      teamId: TEAM_ID,
      keyId: KEY_ID,
      privateKey,
      fetcher,
      nowMs: NOW_MS,
    });

    expect(ok).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("returns false and never throws on a network error", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("network down");
    });

    const ok = await revokeAppleAuthorization("good_code", {
      teamId: TEAM_ID,
      keyId: KEY_ID,
      privateKey,
      fetcher,
      nowMs: NOW_MS,
    });

    expect(ok).toBe(false);
  });
});
