import { verifyAssertion, verifyAttestation } from "node-app-attest";

/**
 * Apple App Attest verification wrapper backed by `node-app-attest`.
 *
 * Delegates all CBOR parsing, X.509 certificate chain validation against
 * Apple's App Attest Root CA, nonce/credCert extension checks, rpIdHash
 * checks, and ECDSA assertion verification to the vetted library.
 */

export interface VerifyIosAttestationInput {
  attestationBase64: string;
  challenge: string;
  keyId: string;
  bundleIdentifier: string;
  teamIdentifier: string;
  allowDevelopmentEnvironment?: boolean;
}

export type VerifyIosAttestationResult =
  | {
      ok: true;
      keyId: string;
      publicKeyPem: string;
      environment: "production" | "development";
    }
  | { ok: false; error: string };

export interface VerifyIosAssertionInput {
  assertionBase64: string;
  payload: string;
  publicKeyPem: string;
  bundleIdentifier: string;
  teamIdentifier: string;
  signCount: number;
}

export type VerifyIosAssertionResult =
  | { ok: true; signCount: number }
  | { ok: false; error: string };

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

function decodeBase64Strict(input: string): Buffer | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length % 4 !== 0 || !BASE64_PATTERN.test(trimmed)) {
    return null;
  }
  const buf = Buffer.from(trimmed, "base64");
  return buf.length > 0 ? buf : null;
}

export function verifyIosAttestation(
  input: VerifyIosAttestationInput,
): VerifyIosAttestationResult {
  if (!input.teamIdentifier || !input.bundleIdentifier || !input.keyId || !input.challenge) {
    return { ok: false, error: "missing_attestation_parameters" };
  }

  const attestation = decodeBase64Strict(input.attestationBase64);
  if (!attestation) {
    return { ok: false, error: "invalid_attestation_encoding" };
  }

  try {
    const result = verifyAttestation({
      attestation,
      challenge: input.challenge,
      keyId: input.keyId,
      bundleIdentifier: input.bundleIdentifier,
      teamIdentifier: input.teamIdentifier,
      allowDevelopmentEnvironment: input.allowDevelopmentEnvironment ?? false,
    });

    return {
      ok: true,
      keyId: result.keyId,
      publicKeyPem: result.publicKey,
      environment: result.environment,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "attestation_verification_failed";
    return { ok: false, error: message };
  }
}

export function verifyIosAssertion(input: VerifyIosAssertionInput): VerifyIosAssertionResult {
  if (
    !input.teamIdentifier ||
    !input.bundleIdentifier ||
    !input.publicKeyPem ||
    !input.payload ||
    !Number.isInteger(input.signCount) ||
    input.signCount < 0
  ) {
    return { ok: false, error: "missing_assertion_parameters" };
  }

  const assertion = decodeBase64Strict(input.assertionBase64);
  if (!assertion) {
    return { ok: false, error: "invalid_assertion_encoding" };
  }

  try {
    const result = verifyAssertion({
      assertion,
      payload: input.payload,
      publicKey: input.publicKeyPem,
      bundleIdentifier: input.bundleIdentifier,
      teamIdentifier: input.teamIdentifier,
      signCount: input.signCount,
    });

    return { ok: true, signCount: result.signCount };
  } catch (err) {
    const message = err instanceof Error ? err.message : "assertion_verification_failed";
    return { ok: false, error: message };
  }
}
