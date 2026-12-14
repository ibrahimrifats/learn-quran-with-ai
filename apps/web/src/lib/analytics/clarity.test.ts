import { describe, expect, it } from "vitest";

import { clarityInitScript, isEuropeanTimeZone, isValidClarityProjectId } from "./clarity";

describe("isValidClarityProjectId", () => {
  it("accepts Clarity ids and rejects anything that could inject script", () => {
    expect(isValidClarityProjectId("zo5lnbsx6c")).toBe(true);
    expect(isValidClarityProjectId("")).toBe(false);
    expect(isValidClarityProjectId('x");alert(1);("')).toBe(false);
  });
});

describe("isEuropeanTimeZone", () => {
  it("matches Europe and the EEA's Atlantic islands", () => {
    for (const zone of ["Europe/Berlin", "Europe/London", "Europe/Zurich", "Atlantic/Canary", "Atlantic/Reykjavik"]) {
      expect(isEuropeanTimeZone(zone)).toBe(true);
    }
  });

  it("leaves the rest of the world alone", () => {
    for (const zone of ["Asia/Dhaka", "America/New_York", "Africa/Cairo", "Atlantic/Bermuda", "", "UTC"]) {
      expect(isEuropeanTimeZone(zone)).toBe(false);
    }
  });
});

describe("clarityInitScript", () => {
  const run = (timeZone: string) => {
    const calls: unknown[][] = [];
    const fakeWindow: Record<string, unknown> = {};
    const fakeDocument = {
      createElement: () => ({}),
      getElementsByTagName: () => [{ parentNode: { insertBefore: () => {} } }],
    };
    const fakeIntl = { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }) };
    new Function("window", "document", "Intl", clarityInitScript("zo5lnbsx6c"))(fakeWindow, fakeDocument, fakeIntl);
    const queue = (fakeWindow.clarity as { q: unknown[][] }).q;
    calls.push(...queue.map((args) => Array.from(args)));
    return calls;
  };

  it("always denies ad storage and grants analytics outside Europe", () => {
    expect(run("Asia/Dhaka")).toEqual([["consentv2", { ad_Storage: "denied", analytics_Storage: "granted" }]]);
  });

  it("keeps European readers cookieless, as Clarity does without a banner", () => {
    expect(run("Europe/Paris")).toEqual([["consentv2", { ad_Storage: "denied", analytics_Storage: "denied" }]]);
  });
});
