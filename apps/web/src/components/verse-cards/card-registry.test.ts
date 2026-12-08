import { describe, expect, it } from "vitest";

import { CARD_RATIOS, DEFAULT_CARD_OPTIONS, type CardVerse } from "@/lib/verse-cards/card-types";

import { CARD_TEMPLATES } from "./card-registry";

const verse: CardVerse = {
  surah: 94,
  ayah: 5,
  arabic: "فَإِنَّ مَعَ ٱلۡعُسۡرِ يُسۡرًا",
  translation: 'So, surely with hardship comes ease <b>"&"</b>.',
  translationLanguage: "en",
  surahEn: "Ash-Sharh",
  surahAr: "سورة الشرح",
};

describe("verse card templates", () => {
  it("has the 20 Noor cards and the 50 AyahCanvas designs, each with a unique id", () => {
    expect(CARD_TEMPLATES.filter((template) => template.group === "noor")).toHaveLength(20);
    expect(CARD_TEMPLATES).toHaveLength(70);
    expect(new Set(CARD_TEMPLATES.map((template) => template.id)).size).toBe(70);
  });

  for (const template of CARD_TEMPLATES) {
    it(`${template.id}: draws the exact Arabic, and text can't inject markup`, () => {
      for (const ratio of CARD_RATIOS) {
        const html = template.render(verse, { ...DEFAULT_CARD_OPTIONS, ratio }, 1);
        // The Arabic is drawn unchanged (INVARIANT 1); Noor cards keep the last word with the marker.
        const words = verse.arabic.split(" ");
        expect(html).toContain(words.slice(0, -1).join(" "));
        expect(html).toContain(words.at(-1));
        expect(html).not.toContain("<b>");
        expect(html).not.toMatch(/\{\{|\$\{|undefined|NaN/);
      }
    });
  }

  it("Noor cards hide the translation and marker when asked", () => {
    const noor = CARD_TEMPLATES[0];
    const html = noor.render(verse, { ...DEFAULT_CARD_OPTIONS, showTranslation: false, showMarker: false }, 1);
    expect(html).not.toContain("hardship");
    expect(html).not.toContain("٥");
  });
});

describe("reader options", () => {
  const noor = CARD_TEMPLATES[0];
  const arabicSize = (html: string) => Number(html.match(/font-size: (\d+)px; line-height: 1\.9/)?.[1]);

  it("the text size slider scales the fitted Arabic size", () => {
    const normal = arabicSize(noor.render(verse, DEFAULT_CARD_OPTIONS, 1));
    const larger = arabicSize(noor.render(verse, { ...DEFAULT_CARD_OPTIONS, textScale: 1.2 }, 1));
    expect(larger).toBe(Math.round((normal / 1) * 1.2));
  });

  it("font choices go through variables, with the design's own font as fallback", () => {
    const html = noor.render(verse, DEFAULT_CARD_OPTIONS, 1);
    expect(html).toContain("var(--card-arabic-font, var(--font-amiri-quran))");
    expect(html).toMatch(/var\(--card-translation-font, var\(--card-font-crimson\), Georgia, serif\)/);
  });
});
