import { describe, expect, it } from "vitest";

import en from "../../src/i18n/messages/en.json";

import {
  androidEscape,
  androidName,
  androidValuesFolder,
  argumentTable,
  flattenMessages,
  matchingEntries,
  placeholderNames,
  swiftName,
  toNativeFormat,
} from "./convert.ts";
import { assertUniqueAndroidNames, renderAndroid, renderStringsdict, renderSwiftKeys } from "./render.ts";

describe("flattenMessages", () => {
  it("flattens nested objects and arrays, and keeps plural objects whole", () => {
    const flat = flattenMessages({ a: { b: "x" }, list: ["p", { q: "r" }], n: { one: "1 day", other: "{count} days" } });
    expect([...flat.keys()]).toEqual(["a.b", "list.0", "list.1.q", "n"]);
    expect(flat.get("n")).toEqual({ one: "1 day", other: "{count} days" });
  });
});

describe("placeholders", () => {
  it("numbers arguments by their English order, whatever order a translation uses", () => {
    const args = placeholderNames("{surah} · Ayah {ayah}");
    expect(toNativeFormat("Ayah {ayah} · {surah}", args, "ios", "k")).toBe("Ayah %2$@ · %1$@");
    expect(toNativeFormat("Ayah {ayah} · {surah}", args, "android", "k")).toBe("Ayah %2$s · %1$s");
  });

  it("makes the plural count an integer and doubles a literal % only when formatted", () => {
    expect(toNativeFormat("{count}% done", ["count"], "ios", "k")).toBe("%1$lld%% done");
    expect(toNativeFormat("100% free", [], "android", "k")).toBe("100% free");
  });

  it("rejects a placeholder that English does not have", () => {
    expect(() => toNativeFormat("{typo}", ["surah"], "ios", "home.position")).toThrow(/typo/);
  });
});

describe("names and folders", () => {
  it("builds valid Android and Swift names", () => {
    expect(androidName("home.continueReading")).toBe("home_continueReading");
    expect(swiftName("faq.items.0.q")).toBe("faqItems0Q");
  });

  it("uses BCP-47 folders for three-letter codes", () => {
    expect(androidValuesFolder("en", "en")).toBe("values");
    expect(androidValuesFolder("bn", "en")).toBe("values-bn");
    expect(androidValuesFolder("ceb", "en")).toBe("values-b+ceb");
  });

  it("escapes Android special characters", () => {
    expect(androidEscape(`It's "<b>"\n@home`)).toBe(`It\\'s \\"&lt;b&gt;\\"\\n@home`);
    expect(androidEscape("@home")).toBe("\\@home");
  });
});

describe("the real en.json", () => {
  const source = flattenMessages(en);
  const args = argumentTable(source);

  it("converts every key on both platforms without a clash", () => {
    expect(() => assertUniqueAndroidNames(source)).not.toThrow();
    expect(() => renderSwiftKeys(source, args)).not.toThrow();
    expect(() => renderAndroid([...source], args, true)).not.toThrow();
  });

  it("gives every plural a {count} to choose the form by", () => {
    expect(renderStringsdict([...source], args)).toContain("NSStringPluralRuleType");
  });

  it("drops keys a translation has that English does not", () => {
    const target = flattenMessages({ home: { title: "Kuran", stray: "x" } });
    expect(matchingEntries(source, target).map(([key]) => key)).toEqual(["home.title"]);
  });
});
