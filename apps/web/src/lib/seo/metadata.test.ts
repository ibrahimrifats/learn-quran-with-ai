import { describe, expect, it } from "vitest";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";

import { alternatesFor, buildPageMetadata, truncate } from "./metadata";
import { SITE_URL } from "./site-config";

describe("alternatesFor", () => {
  it("lists every locale plus x-default, English without a prefix", () => {
    const languages = alternatesFor("/surah/al-mulk");

    expect(Object.keys(languages)).toHaveLength(SUPPORTED_LOCALE_CODES.length + 1);
    expect(languages.en).toBe(`${SITE_URL}/surah/al-mulk`);
    expect(languages.bn).toBe(`${SITE_URL}/bn/surah/al-mulk`);
    expect(languages["x-default"]).toBe(`${SITE_URL}/surah/al-mulk`);
  });

  it("is identical whichever version asks, so the links are reciprocal", () => {
    expect(alternatesFor("/faq")).toEqual(alternatesFor("/faq"));
  });

  it("omits x-default when English is not in the set", () => {
    const languages = alternatesFor("/surah/al-baqarah/255", ["bn"]);
    expect(languages).toEqual({ bn: `${SITE_URL}/bn/surah/al-baqarah/255` });
  });

  it("maps the home page to the bare site address", () => {
    expect(alternatesFor("/", ["en", "ar"])).toEqual({
      en: SITE_URL,
      ar: `${SITE_URL}/ar`,
      "x-default": SITE_URL,
    });
  });
});

describe("buildPageMetadata", () => {
  it("gives a self canonical that matches og:url", () => {
    const metadata = buildPageMetadata({
      locale: "bn",
      path: "/surah/al-mulk",
      title: "Al-Mulk",
    });

    expect(metadata.alternates?.canonical).toBe(`${SITE_URL}/bn/surah/al-mulk`);
    expect(metadata.openGraph?.url).toBe(`${SITE_URL}/bn/surah/al-mulk`);
    expect(metadata.openGraph?.locale).toBe("bn");
    expect(JSON.stringify(metadata.openGraph?.images)).toContain(`${SITE_URL}/og/home.jpg`);
    expect(metadata.robots).toBeUndefined();
  });

  it("uses the page's own preview image when given one", () => {
    const metadata = buildPageMetadata({ locale: "en", path: "/practice", image: "practice" });

    expect(JSON.stringify(metadata.openGraph?.images)).toContain(`${SITE_URL}/og/practice.jpg`);
    expect(JSON.stringify(metadata.twitter?.images)).toContain(`${SITE_URL}/og/practice.jpg`);
  });

  it("marks thin pages noindex but still followed, with no hreflang", () => {
    const metadata = buildPageMetadata({
      locale: "fr",
      path: "/surah/al-baqarah/255",
      index: false,
    });

    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.alternates?.languages).toBeUndefined();
  });

  it("shortens long descriptions for search snippets", () => {
    const metadata = buildPageMetadata({
      locale: "en",
      path: "/faq",
      description: "word ".repeat(100),
    });
    expect((metadata.description ?? "").length).toBeLessThanOrEqual(160);
  });
});

describe("truncate", () => {
  it("keeps short text and collapses whitespace", () => {
    expect(truncate("  a \n b  ")).toBe("a b");
  });

  it("cuts at a word edge and adds an ellipsis", () => {
    const result = truncate("alpha beta gamma delta", 15);
    expect(result).toBe("alpha beta…");
  });
});
