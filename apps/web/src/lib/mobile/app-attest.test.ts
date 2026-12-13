import { createHash, createSign, generateKeyPairSync } from "node:crypto";

import { describe, expect, it } from "vitest";

import { verifyIosAssertion, verifyIosAttestation } from "./app-attest";

const TEAM_ID = "V8H6LQ9448";
const BUNDLE_ID = "com.learnquranwithai.noor";

/** Minimal CBOR encoder for test fixture maps with text keys and byte-string values. */
function cborHeader(majorType: number, length: number): Buffer {
  const prefix = majorType << 5;
  if (length < 24) return Buffer.from([prefix | length]);
  if (length < 256) return Buffer.from([prefix | 24, length]);
  const buf = Buffer.alloc(3);
  buf[0] = prefix | 25;
  buf.writeUInt16BE(length, 1);
  return buf;
}

function encodeCborBytesMap(entries: Record<string, Buffer>): Buffer {
  const keys = Object.keys(entries);
  const parts: Buffer[] = [cborHeader(5, keys.length)];
  for (const key of keys) {
    const keyBuf = Buffer.from(key, "utf8");
    const valBuf = entries[key];
    parts.push(cborHeader(3, keyBuf.length), keyBuf, cborHeader(2, valBuf.length), valBuf);
  }
  return Buffer.concat(parts);
}

/**
 * Builds a spec-compliant Apple App Attest assertion CBOR blob signed by a
 * test P-256 keypair, matching Apple's DCAppAttestService.generateAssertion
 * wire format:
 *   authenticatorData = sha256(teamId + "." + bundleId) (32B) || flags (1B) || counter (4B BE)
 *   nonce = sha256(authenticatorData || sha256(payload))
 *   signature = ECDSA-SHA256-DER(privateKey, nonce)
 */
function buildAssertionFixture(params: {
  teamId: string;
  bundleId: string;
  counter: number;
  payload: string;
  privateKeyPem: string;
}): string {
  const rpIdHash = createHash("sha256")
    .update(`${params.teamId}.${params.bundleId}`)
    .digest();
  const flags = Buffer.from([0x01]);
  const counterBuf = Buffer.alloc(4);
  counterBuf.writeUInt32BE(params.counter, 0);
  const authenticatorData = Buffer.concat([rpIdHash, flags, counterBuf]);

  const clientDataHash = createHash("sha256").update(params.payload).digest();
  const nonce = createHash("sha256")
    .update(Buffer.concat([authenticatorData, clientDataHash]))
    .digest();

  const signer = createSign("SHA256");
  signer.update(nonce);
  signer.end();
  const signature = signer.sign(params.privateKeyPem);

  return encodeCborBytesMap({ signature, authenticatorData }).toString("base64");
}

describe("app-attest", () => {
  describe("verifyIosAssertion", () => {
    const { publicKey, privateKey } = generateKeyPairSync("ec", {
      namedCurve: "prime256v1",
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });

    it("accepts a valid assertion and advances signCount", () => {
      const payload = JSON.stringify({ challenge: "nonce-123", action: "refresh" });
      const assertionBase64 = buildAssertionFixture({
        teamId: TEAM_ID,
        bundleId: BUNDLE_ID,
        counter: 1,
        payload,
        privateKeyPem: privateKey,
      });

      const result = verifyIosAssertion({
        assertionBase64,
        payload,
        publicKeyPem: publicKey,
        bundleIdentifier: BUNDLE_ID,
        teamIdentifier: TEAM_ID,
        signCount: 0,
      });

      expect(result).toEqual({ ok: true, signCount: 1 });
    });

    it("rejects replayed assertions where counter does not increase", () => {
      const payload = "nonce-replay";
      const assertionBase64 = buildAssertionFixture({
        teamId: TEAM_ID,
        bundleId: BUNDLE_ID,
        counter: 5,
        payload,
        privateKeyPem: privateKey,
      });

      const result = verifyIosAssertion({
        assertionBase64,
        payload,
        publicKeyPem: publicKey,
        bundleIdentifier: BUNDLE_ID,
        teamIdentifier: TEAM_ID,
        signCount: 5,
      });

      expect(result.ok).toBe(false);
    });

    it("rejects assertions signed for a different bundle ID", () => {
      const payload = "nonce-wrong-bundle";
      const assertionBase64 = buildAssertionFixture({
        teamId: TEAM_ID,
        bundleId: "com.evil.clone",
        counter: 1,
        payload,
        privateKeyPem: privateKey,
      });

      const result = verifyIosAssertion({
        assertionBase64,
        payload,
        publicKeyPem: publicKey,
        bundleIdentifier: BUNDLE_ID,
        teamIdentifier: TEAM_ID,
        signCount: 0,
      });

      expect(result.ok).toBe(false);
    });

    it("rejects assertions over a different payload", () => {
      const assertionBase64 = buildAssertionFixture({
        teamId: TEAM_ID,
        bundleId: BUNDLE_ID,
        counter: 2,
        payload: "original-nonce",
        privateKeyPem: privateKey,
      });

      const result = verifyIosAssertion({
        assertionBase64,
        payload: "tampered-nonce",
        publicKeyPem: publicKey,
        bundleIdentifier: BUNDLE_ID,
        teamIdentifier: TEAM_ID,
        signCount: 1,
      });

      expect(result.ok).toBe(false);
    });

    it("rejects malformed base64 and missing parameters", () => {
      expect(
        verifyIosAssertion({
          assertionBase64: "not valid base64!!!",
          payload: "x",
          publicKeyPem: publicKey,
          bundleIdentifier: BUNDLE_ID,
          teamIdentifier: TEAM_ID,
          signCount: 0,
        }),
      ).toEqual({ ok: false, error: "invalid_assertion_encoding" });

      expect(
        verifyIosAssertion({
          assertionBase64: "AAAA",
          payload: "",
          publicKeyPem: publicKey,
          bundleIdentifier: BUNDLE_ID,
          teamIdentifier: TEAM_ID,
          signCount: 0,
        }),
      ).toEqual({ ok: false, error: "missing_assertion_parameters" });
    });
  });

  describe("verifyIosAttestation", () => {
    it("rejects invalid base64 encoding", () => {
      expect(
        verifyIosAttestation({
          attestationBase64: "###",
          challenge: "nonce-1",
          keyId: "key-1",
          bundleIdentifier: BUNDLE_ID,
          teamIdentifier: TEAM_ID,
        }),
      ).toEqual({ ok: false, error: "invalid_attestation_encoding" });
    });

    it("rejects missing required parameters", () => {
      expect(
        verifyIosAttestation({
          attestationBase64: "AAAA",
          challenge: "nonce-1",
          keyId: "key-1",
          bundleIdentifier: BUNDLE_ID,
          teamIdentifier: "",
        }),
      ).toEqual({ ok: false, error: "missing_attestation_parameters" });
    });

    it("rejects forged/untrusted attestation CBOR payloads", () => {
      const forged = encodeCborBytesMap({
        fmt: Buffer.from("apple-appattest"),
        authData: Buffer.alloc(37),
      }).toString("base64");

      const result = verifyIosAttestation({
        attestationBase64: forged,
        challenge: "nonce-1",
        keyId: "key-1",
        bundleIdentifier: BUNDLE_ID,
        teamIdentifier: TEAM_ID,
      });
      expect(result.ok).toBe(false);
    });
  });
});
