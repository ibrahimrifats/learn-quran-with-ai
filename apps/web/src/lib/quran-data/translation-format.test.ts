import { describe, expect, it } from "vitest";

import { stripFootnoteMarkers, translationCredit, translationSourceUrl } from "./translation-format";

describe("translationCredit", () => {
  it("names the source, the publisher and the version", () => {
    const file = { translationId: "bengali_rwwad", publisher: "Rowwad Translation Center", version: "1.1.4" };
    expect(translationCredit(file)).toBe("QuranEnc.com · Rowwad Translation Center · v1.1.4");
  });

  it("falls back to the id for a file from before the credits", () => {
    expect(translationCredit({ translationId: "english_hilali_khan" })).toBe("QuranEnc.com · Hilali Khan");
  });

  it("links to the translation's own page", () => {
    expect(translationSourceUrl("bengali_rwwad")).toBe("https://quranenc.com/en/browse/bengali_rwwad");
  });
});

it("strips the markers only, never other brackets", () => {
  expect(stripFootnoteMarkers("Alif, Lām, Meem.[2] [All] praise")).toBe("Alif, Lām, Meem. [All] praise");
});
