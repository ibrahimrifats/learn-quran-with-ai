/** The iOS app's identifier, as registered with Apple. */
const IOS_BUNDLE_ID = "com.learnquranwithai.noor";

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
