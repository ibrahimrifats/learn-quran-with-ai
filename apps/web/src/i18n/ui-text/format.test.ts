import { describe, expect, it } from "vitest";

import { format, formatPlural } from "./format";

describe("format", () => {
  it("fills placeholders", () => {
    expect(format("Read {name} with AI", { name: "Al-Fatihah" })).toBe("Read Al-Fatihah with AI");
  });

  it("keeps unknown placeholders visible so typos are easy to spot", () => {
    expect(format("Hello {nmae}", { name: "x" })).toBe("Hello {nmae}");
  });
});

describe("formatPlural", () => {
  const surahs = { one: "{count} surah", other: "{count} surahs" };

  it("picks the English form by count", () => {
    expect(formatPlural("en", surahs, 1)).toBe("1 surah");
    expect(formatPlural("en", surahs, 3)).toBe("3 surahs");
  });

  it("uses Arabic's extra categories when the translation has them", () => {
    const arabic = { one: "سورة واحدة", two: "سورتان", few: "{count} سور", many: "{count} سورة", other: "{count} سورة" };
    expect(formatPlural("ar", arabic, 2)).toBe("سورتان");
    expect(formatPlural("ar", arabic, 5)).toBe("5 سور");
  });

  it("falls back to 'other' when a category is missing", () => {
    expect(formatPlural("ar", { other: "{count} سورة" }, 2)).toBe("2 سورة");
  });
});
