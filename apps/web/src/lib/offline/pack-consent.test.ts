import { describe, expect, it } from "vitest";

import { EMPTY_CONSENT, acceptLocale, decidePack, declineLocale, parseConsent } from "./pack-consent";

describe("decidePack", () => {
  it("downloads the first language without asking (the install)", () => {
    expect(decidePack(EMPTY_CONSENT, "bn")).toBe("auto");
  });

  it("asks for a language switched to later", () => {
    expect(decidePack(acceptLocale(EMPTY_CONSENT, "en"), "bn")).toBe("ask");
  });

  it("keeps downloading an accepted language (a new app version re-caches it)", () => {
    expect(decidePack(acceptLocale(EMPTY_CONSENT, "bn"), "bn")).toBe("auto");
  });

  it("does not ask again after Not now", () => {
    const consent = declineLocale(acceptLocale(EMPTY_CONSENT, "en"), "bn");
    expect(decidePack(consent, "bn")).toBe("skip");
  });

  it("a later yes overrides an earlier no", () => {
    const consent = acceptLocale(declineLocale(acceptLocale(EMPTY_CONSENT, "en"), "bn"), "bn");
    expect(consent).toEqual({ accepted: ["en", "bn"], declined: [] });
  });
});

describe("parseConsent", () => {
  it("treats missing or broken storage as no answer", () => {
    expect(parseConsent(null)).toEqual(EMPTY_CONSENT);
    expect(parseConsent("{not json")).toEqual(EMPTY_CONSENT);
  });

  it("drops anything that is not a locale code", () => {
    expect(parseConsent('{"accepted":["bn","<script>",3],"declined":"ar"}')).toEqual({ accepted: ["bn"], declined: [] });
  });
});
