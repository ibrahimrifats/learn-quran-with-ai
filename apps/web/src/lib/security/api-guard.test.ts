import { describe, expect, it } from "vitest";

import { checkApiRequest, type GuardInput } from "./api-guard";

const base: GuardInput = {
  method: "GET",
  pathname: "/api/tafseer/en/al-fatihah/1",
  host: "learnquranwithai.org",
  origin: null,
  secFetchSite: "same-origin",
  siteOrigin: "https://learnquranwithai.org",
};
const run = (patch: Partial<GuardInput>) => checkApiRequest({ ...base, ...patch }).allowed;

describe("checkApiRequest", () => {
  it("allows our own pages", () => {
    expect(run({})).toBe(true);
    expect(run({ method: "POST", origin: "https://learnquranwithai.org" })).toBe(true);
  });

  it("allows the www host and localhost by request host", () => {
    expect(run({ method: "POST", origin: "http://localhost:3000", host: "localhost:3000" })).toBe(true);
  });

  it("refuses other websites", () => {
    expect(run({ secFetchSite: "cross-site" })).toBe(false);
    expect(run({ origin: "https://evil.example" })).toBe(false);
    expect(run({ method: "POST", origin: "https://evil.example", secFetchSite: "same-origin" })).toBe(false);
  });

  it("refuses writes without our Origin", () => {
    expect(run({ method: "POST", origin: null })).toBe(false);
    expect(run({ method: "POST", origin: "null" })).toBe(false);
  });

  it("lets Stripe's webhook and the OAuth callback through", () => {
    expect(run({ method: "POST", pathname: "/api/stripe/webhook", origin: null, secFetchSite: "none" })).toBe(true);
    expect(run({ pathname: "/api/auth/callback", secFetchSite: "cross-site" })).toBe(true);
  });

  it("exempts /api/mobile/v1/* from the browser Origin check", () => {
    expect(run({ method: "POST", pathname: "/api/mobile/v1/attest/register", origin: null, secFetchSite: null })).toBe(true);
    expect(run({ method: "PUT", pathname: "/api/mobile/v1/me/profile", origin: null, secFetchSite: "none" })).toBe(true);
  });

  it("does not exempt look-alike paths", () => {
    expect(run({ method: "POST", pathname: "/api/stripe/webhooks-evil", origin: null })).toBe(false);
    expect(run({ method: "POST", pathname: "/api/mobile", origin: null })).toBe(false);
    expect(run({ method: "POST", pathname: "/api/mobile/v2/me/profile", origin: null })).toBe(false);
    expect(run({ method: "POST", pathname: "/api/mobile/v10/me/profile", origin: null })).toBe(false);
    expect(run({ method: "POST", pathname: "/api/mobile-evil/v1/test", origin: null })).toBe(false);
  });
});
