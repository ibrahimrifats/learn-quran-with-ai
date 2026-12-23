import { createSign, generateKeyPairSync } from "node:crypto";

import { describe, expect, it } from "vitest";

import { googleAccessToken } from "./google-access-token";
import { parseDeviceKey, registrationNonce, verifyDeviceSignature, verifyPlayIntegrity } from "./play-integrity";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const CERT = "ab".repeat(32);
const input = {
  integrityToken: "token",
  expectedPackageName: "com.learnquranwithai.noor",
  expectedCertSha256: [CERT],
  expectedNonce: "nonce-123",
};

interface Verdict {
  package?: string;
  nonce?: string;
  at?: number;
  app?: string;
  cert?: string;
  device?: string[];
}

const google = (verdict: Verdict = {}, status = 200) => ({
  nowMs: NOW,
  getToken: async () => "access",
  fetcher: (async () =>
    Response.json(
      {
        tokenPayloadExternal: {
          requestDetails: {
            requestPackageName: verdict.package ?? input.expectedPackageName,
            nonce: verdict.nonce ?? `${input.expectedNonce}==`,
            timestampMillis: String(verdict.at ?? NOW),
          },
          appIntegrity: {
            appRecognitionVerdict: verdict.app ?? "PLAY_RECOGNIZED",
            certificateSha256Digest: [Buffer.from(verdict.cert ?? CERT, "hex").toString("base64url")],
          },
          deviceIntegrity: verdict.device ? { deviceRecognitionVerdict: verdict.device } : {},
        },
      },
      { status },
    )) as typeof fetch,
});
const genuine = { device: ["MEETS_DEVICE_INTEGRITY"] };

describe("verifyPlayIntegrity", () => {
  it("accepts our Play Store app on a genuine device", async () => {
    expect(await verifyPlayIntegrity(input, google(genuine))).toEqual({ ok: true });
  });

  it.each<[string, Verdict]>([
    ["another package", { ...genuine, package: "com.other" }],
    ["another nonce", { ...genuine, nonce: "replayed" }],
    ["an old verdict", { ...genuine, at: NOW - 10 * 60 * 1000 }],
    ["a repackaged app", { ...genuine, app: "UNRECOGNIZED_VERSION" }],
    ["another signing key", { ...genuine, cert: "cd".repeat(32) }],
    ["an emulator or rooted device", {}],
  ])("rejects %s", async (_name, verdict) => {
    expect(await verifyPlayIntegrity(input, google(verdict))).toEqual({ ok: false, error: "attestation_failed" });
  });

  it("separates a bad token from Google being down", async () => {
    expect(await verifyPlayIntegrity(input, google({}, 400))).toMatchObject({ error: "attestation_failed" });
    expect(await verifyPlayIntegrity(input, google({}, 503))).toMatchObject({ error: "play_integrity_unavailable" });
  });

  it("fails closed without credentials or a known signing key", async () => {
    const error = "play_integrity_not_configured";
    expect(await verifyPlayIntegrity(input, { ...google(genuine), getToken: async () => null })).toEqual({ ok: false, error });
    expect(await verifyPlayIntegrity({ ...input, expectedCertSha256: [] }, google(genuine))).toEqual({ ok: false, error });
  });
});

describe("device key", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const spki = publicKey.export({ format: "der", type: "spki" }).toString("base64");

  it("verifies the app's signature over this challenge only", () => {
    const { pem } = parseDeviceKey(spki)!;
    const signature = createSign("SHA256").update("challenge-1").sign(privateKey, "base64");
    expect(verifyDeviceSignature(pem, "challenge-1", signature)).toBe(true);
    expect(verifyDeviceSignature(pem, "challenge-2", signature)).toBe(false);
    expect(verifyDeviceSignature(pem, "challenge-1", "not a signature")).toBe(false);
  });

  it("accepts only P-256 keys", () => {
    const rsa = generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ format: "der", type: "spki" });
    expect(parseDeviceKey(rsa.toString("base64"))).toBeNull();
    expect(parseDeviceKey("garbage")).toBeNull();
  });

  it("binds the nonce to the key", () => {
    expect(registrationNonce("challenge", spki)).not.toBe(registrationNonce("challenge", "other"));
  });
});

describe("googleAccessToken", () => {
  it("signs a request, then reuses the token", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const credentialsJson = JSON.stringify({
      client_email: "noor@example.iam.gserviceaccount.com",
      private_key: privateKey.export({ format: "pem", type: "pkcs8" }),
    });
    let calls = 0;
    const fetcher = (async () => {
      calls++;
      return Response.json({ access_token: "t1" });
    }) as typeof fetch;
    const options = { credentialsJson, fetcher, nowMs: NOW };
    expect(await googleAccessToken("scope", options)).toBe("t1");
    expect(await googleAccessToken("scope", options)).toBe("t1");
    expect(calls).toBe(1);
  });

  it("is null without credentials", async () => {
    expect(await googleAccessToken("other", { credentialsJson: "" })).toBeNull();
  });
});
