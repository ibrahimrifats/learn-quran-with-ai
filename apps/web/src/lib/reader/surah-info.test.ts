import { describe, expect, it } from "vitest";

import type { SurahInfoManifest } from "@/types/tadabbur";

import { resolveSurahInfoLanguage } from "./surah-info";

const manifest: SurahInfoManifest = {
  provider: { name: "Test" },
  languages: [
    { languageCode: "en", author: "A", source: "S", surahs: [1, 2, 3] },
    { languageCode: "ur", author: "A", source: "S", surahs: [1, 2] },
  ],
};

describe("resolveSurahInfoLanguage", () => {
  it("uses the app language when it has this surah", () => {
    expect(resolveSurahInfoLanguage("ur", 2, manifest)).toBe("ur");
  });

  it("falls back to English for a missing surah or language", () => {
    expect(resolveSurahInfoLanguage("ur", 3, manifest)).toBe("en");
    expect(resolveSurahInfoLanguage("bn", 1, manifest)).toBe("en");
    expect(resolveSurahInfoLanguage("ur", 1, null)).toBe("en");
  });
});
