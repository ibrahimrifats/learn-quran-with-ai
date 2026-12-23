import { describe, expect, it } from "vitest";

import { appleAppSiteAssociation } from "./app-links";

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
