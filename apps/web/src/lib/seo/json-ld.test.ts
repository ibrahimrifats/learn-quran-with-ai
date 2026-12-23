import { describe, expect, it } from "vitest";

import { breadcrumbs, faqPage, graph, mobileApplications, organization, toJsonLdScript, webApplication, website } from "./json-ld";

describe("JSON-LD", () => {
  it("describes the free app with a zero-price offer and no ratings", () => {
    const app = webApplication("Read the Quran.");

    expect(app.isAccessibleForFree).toBe(true);
    expect(app.offers).toEqual({
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    });
    expect(app).not.toHaveProperty("aggregateRating");
  });

  it("names the phone apps only once they are in a store", () => {
    expect(mobileApplications("Read.", { appStoreUrl: "", playStoreUrl: null })).toEqual([]);
    const [app, ...others] = mobileApplications("Read.", { appStoreUrl: "https://apps.apple.com/app/id1", playStoreUrl: null });
    expect(others).toEqual([]);
    expect(app).toMatchObject({ "@type": "MobileApplication", operatingSystem: "iOS", installUrl: "https://apps.apple.com/app/id1" });
    expect(app).not.toHaveProperty("aggregateRating");
  });

  it("links the website and app to the organization by @id", () => {
    const org = organization();
    const site = website("Read the Quran.", ["en", "bn"]);

    expect(site.publisher).toEqual({ "@id": org["@id"] });
    expect(site.inLanguage).toEqual(["en", "bn"]);
  });

  it("numbers breadcrumb items from 1", () => {
    const trail = breadcrumbs([
      { name: "Home", url: "https://example.org" },
      { name: "Al-Mulk", url: "https://example.org/surah/al-mulk" },
    ]);

    expect(trail.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://example.org",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Al-Mulk",
        item: "https://example.org/surah/al-mulk",
      },
    ]);
  });

  it("maps FAQ items to questions with accepted answers", () => {
    const faq = faqPage([{ q: "Is it free?", a: "Yes." }]);
    expect(faq.mainEntity).toEqual([
      {
        "@type": "Question",
        name: "Is it free?",
        acceptedAnswer: { "@type": "Answer", text: "Yes." },
      },
    ]);
  });

  it("can never close its <script> tag", () => {
    const script = toJsonLdScript(graph(faqPage([{ q: "</script><script>alert(1)</script>", a: "x" }])));

    expect(script).not.toContain("</script>");
    expect(script).toContain("\\u003c/script>");
    expect(JSON.parse(script)["@graph"][0].mainEntity[0].name).toBe("</script><script>alert(1)</script>");
  });
});
