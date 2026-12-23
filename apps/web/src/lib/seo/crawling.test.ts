import { describe, expect, it } from "vitest";


import { robotsRules } from "./robots-rules";
import { coreSitemap, ENGLISH_ONLY_SITEMAP_PATHS, tafseerSitemap } from "./sitemap-entries";
import { SITE_URL } from "./site-config";

type Rule = {
  userAgent?: string | string[];
  allow?: string | string[];
  disallow?: string | string[];
};

const ruleFor = (rules: Rule[], agent: string) => rules.find((rule) => [rule.userAgent].flat().includes(agent));

describe("robots rules", () => {
  it("keeps AI search crawlers allowed when training crawlers are blocked", () => {
    const rules = robotsRules(false) as Rule[];

    expect(ruleFor(rules, "GPTBot")?.disallow).toBe("/");
    expect(ruleFor(rules, "ClaudeBot")?.disallow).toBe("/");
    expect(ruleFor(rules, "OAI-SearchBot")?.allow).toBe("/");
    expect(ruleFor(rules, "Claude-SearchBot")?.allow).toBe("/");
    expect(ruleFor(rules, "PerplexityBot")?.allow).toBe("/");
  });

  it("allows training crawlers on public pages only, when allowed", () => {
    const gptBot = ruleFor(robotsRules(true) as Rule[], "GPTBot");
    expect(gptBot?.allow).toBe("/");
    expect(gptBot?.disallow).toContain("/api/");
  });

  it("never lets any agent into private endpoints", () => {
    for (const rule of robotsRules(true) as Rule[]) expect(rule.disallow).toContain("/api/");
  });
});

describe("core sitemap", () => {
  it("lists every core page in every locale with absolute URLs", () => {
    const entries = coreSitemap([{ slug: "al-fatihah" }], ["en", "bn"]);
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain(SITE_URL);
    expect(urls).toContain(`${SITE_URL}/bn/surah/al-fatihah`);
    expect(urls).toContain(`${SITE_URL}/leaderboard`);
    // 5 core pages + 1 surah per locale, plus the English-only pages once.
    expect(urls).toHaveLength(2 * 6 + ENGLISH_ONLY_SITEMAP_PATHS.length);
  });
});

describe("tafseer sitemap", () => {
  it("lists each covered ayah once, in order, and no surah without the language's own tafseer", () => {
    const coverage = { languageCode: "bn", surahs: { 1: [[2, 3], [1, 2]] as [number, number][] }, bytes: { 1: 10 } };
    const entries = tafseerSitemap(coverage, [{ slug: "al-fatihah", number: 1 }, { slug: "al-mulk", number: 67 }]);

    expect(entries.map((e) => e.url)).toEqual([1, 2, 3].map((ayah) => `${SITE_URL}/bn/surah/al-fatihah/${ayah}`));
  });
});
