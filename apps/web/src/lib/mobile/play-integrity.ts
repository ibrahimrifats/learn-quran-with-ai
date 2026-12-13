/**
 * Android Play Integrity verification stub.
 *
 * Kept behind `app_clients.enabled = false` for `noor-android` until the
 * Android app is built and a Play Integrity service account is configured.
 */

export interface VerifyPlayIntegrityInput {
  integrityToken: string;
  expectedPackageName: string;
  expectedCertSha256: readonly string[];
  expectedNonce: string;
}

export type VerifyPlayIntegrityResult =
  | { ok: true; environment: "production" | "development" }
  | { ok: false; error: "play_integrity_not_enabled" };

export async function verifyPlayIntegrity(
  _input: VerifyPlayIntegrityInput,
): Promise<VerifyPlayIntegrityResult> {
  void _input;
  return { ok: false, error: "play_integrity_not_enabled" };
}
