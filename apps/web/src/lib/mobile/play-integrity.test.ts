import { describe, expect, it } from "vitest";

import { verifyPlayIntegrity } from "./play-integrity";

describe("play-integrity stub", () => {
  it("rejects tokens while Android is disabled", async () => {
    const result = await verifyPlayIntegrity({
      integrityToken: "token",
      expectedPackageName: "com.learnquranwithai.noor",
      expectedCertSha256: [],
      expectedNonce: "nonce-123",
    });

    expect(result).toEqual({ ok: false, error: "play_integrity_not_enabled" });
  });
});
