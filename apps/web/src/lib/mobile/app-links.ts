/** The iOS app's identifier, as registered with Apple. */
export const IOS_BUNDLE_ID = "com.learnquranwithai.noor";

/**
 * Tells iOS that invite links open in the app when it is installed. Only
 * `/i/{code}`: every other page stays in the browser.
 *
 * Null without a valid team id: a wrong file is cached by Apple for days, a
 * missing one is asked for again.
 */
export function appleAppSiteAssociation(teamId: string | undefined) {
  if (!teamId || !/^[A-Z0-9]{10}$/.test(teamId)) return null;
  return {
    applinks: {
      details: [{ appIDs: [`${teamId}.${IOS_BUNDLE_ID}`], components: [{ "/": "/i/*" }] }],
    },
  };
}

/** The Android app's identifier, as published on Google Play. */
const ANDROID_PACKAGE = "com.learnquranwithai.noor";
const SHA256_FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

/**
 * The same for Android: which signed app may open our links. Several
 * fingerprints are separated by commas (Play's signing key and the upload key).
 */
export function androidAssetLinks(fingerprints: string | undefined) {
  const list = (fingerprints ?? "").split(",").map((value) => value.trim().toUpperCase()).filter(Boolean);
  if (list.length === 0 || !list.every((value) => SHA256_FINGERPRINT.test(value))) return null;
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: list },
    },
  ];
}
