import { describe, expect, it } from "vitest";

import { countryCodeToFlag } from "./leaderboard-styles";

describe("countryCodeToFlag", () => {
  it("converts ISO alpha-2 codes to flag emojis and falls back for invalid codes", () => {
    expect(countryCodeToFlag("US")).toBe("🇺🇸");
    expect(countryCodeToFlag("bd")).toBe("🇧🇩");
    expect(countryCodeToFlag("TR")).toBe("🇹🇷");
    expect(countryCodeToFlag("KE")).toBe("🇰🇪");
    expect(countryCodeToFlag("???")).toBe("🌍");
  });
});
