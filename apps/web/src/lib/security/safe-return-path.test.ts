import { describe, expect, it } from "vitest";

import { safeReturnPath } from "./safe-return-path";

describe("safeReturnPath", () => {
  it("keeps same-site paths with their query and hash", () => {
    expect(safeReturnPath("/surah/al-fatihah?mode=practice#ayah-3")).toBe("/surah/al-fatihah?mode=practice#ayah-3");
    expect(safeReturnPath("/bn/surah")).toBe("/bn/surah");
  });

  it("rejects empty and non-path values", () => {
    expect(safeReturnPath(null)).toBeNull();
    expect(safeReturnPath("")).toBeNull();
    expect(safeReturnPath("https://evil.example")).toBeNull();
    expect(safeReturnPath("javascript:alert(1)")).toBeNull();
  });

  it("rejects protocol-relative and backslash tricks", () => {
    expect(safeReturnPath("//evil.example")).toBeNull();
    expect(safeReturnPath("/\\evil.example")).toBeNull();
  });

  it("rejects tabs and newlines that parsers strip into //", () => {
    // searchParams.get() decodes %09 and %0a into these characters.
    expect(safeReturnPath("/\t/evil.example")).toBeNull();
    expect(safeReturnPath("/\n/evil.example")).toBeNull();
    expect(safeReturnPath("/\r/evil.example")).toBeNull();
    expect(safeReturnPath(new URLSearchParams("next=/%09/evil.example").get("next"))).toBeNull();
  });
});
