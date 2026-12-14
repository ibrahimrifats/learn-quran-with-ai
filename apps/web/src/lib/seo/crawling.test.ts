import { describe, expect, it } from "vitest";

import type { Tafseer } from "@/types/quran";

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
  const entry = (ayahNumber: number, languageCode: string): Tafseer => ({
    ayahNumber,
    languageCode,
    sourceName: "Source",
    sourceDescription: null,
    paragraphs: ["…"],
  });

  it("lists only ayat with the language's own tafseer, not the English fallback", async () => {
    const load = async (slug: string) =>
      slug === "al-fatihah" ? [entry(2, "bn"), entry(1, "bn"), entry(1, "bn")] : [entry(1, "en")];

    const entries = await tafseerSitemap("bn", [{ slug: "al-fatihah" }, { slug: "al-mulk" }], load);

    expect(entries.map((e) => e.url)).toEqual([
      `${SITE_URL}/bn/surah/al-fatihah/1`,
      `${SITE_URL}/bn/surah/al-fatihah/2`,
    ]);
  });
});
