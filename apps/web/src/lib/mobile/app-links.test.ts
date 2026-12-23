import { describe, expect, it } from "vitest";

import { androidAssetLinks, appleAppSiteAssociation } from "./app-links";

describe("appleAppSiteAssociation", () => {
  it("opens only invite links in the app", () => {
    expect(appleAppSiteAssociation("ABCDE12345")).toEqual({
      applinks: {
        details: [{ appIDs: ["ABCDE12345.com.learnquranwithai.noor"], components: [{ "/": "/i/*" }] }],
      },
    });
  });

  it("publishes nothing without a real team id", () => {
    expect(appleAppSiteAssociation(undefined)).toBeNull();
    expect(appleAppSiteAssociation("")).toBeNull();
    expect(appleAppSiteAssociation("your-team-id")).toBeNull();
  });
});

describe("androidAssetLinks", () => {
  const fingerprint = Array(32).fill("AB").join(":");

  it("names our app and every certificate", () => {
    const [entry] = androidAssetLinks(`${fingerprint}, ${fingerprint.toLowerCase()}`) ?? [];
    expect(entry.target).toEqual({
      namespace: "android_app",
      package_name: "com.learnquranwithai.noor",
      sha256_cert_fingerprints: [fingerprint, fingerprint],
    });
  });

  it("publishes nothing when a fingerprint is missing or mistyped", () => {
    expect(androidAssetLinks(undefined)).toBeNull();
    expect(androidAssetLinks(`${fingerprint},AB:CD`)).toBeNull();
  });
});
