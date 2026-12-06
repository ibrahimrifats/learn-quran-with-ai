import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { defaultScriptFor, isArabicScript, resolveScript, type IndopakSurahFile } from "./arabic-script";

describe("arabic script", () => {
  it("defaults to IndoPak where readers learn in it, Uthmani elsewhere", () => {
    expect(defaultScriptFor("bn")).toBe("indopak");
    expect(defaultScriptFor("ur")).toBe("indopak");
    expect(defaultScriptFor("en")).toBe("uthmani");
    expect(defaultScriptFor("ar")).toBe("uthmani");
  });

  it("uses the reader's choice over the language default", () => {
    expect(resolveScript("uthmani", "bn")).toBe("uthmani");
    expect(resolveScript(null, "bn")).toBe("indopak");
  });

  it("accepts only known scripts", () => {
    expect(isArabicScript("indopak")).toBe(true);
    expect(isArabicScript("madani")).toBe(false);
    expect(isArabicScript(null)).toBe(false);
  });

  // Recitation marks words by index: every IndoPak word must line up with a Uthmani word.
  it("has as many IndoPak words as Uthmani words in every ayah", () => {
    const dataDir = path.resolve(__dirname, "../../../public/quran");
    for (let surah = 1; surah <= 114; surah++) {
      const uthmani = JSON.parse(readFileSync(path.join(dataDir, "arabic", `${surah}.json`), "utf8")) as { ayat: { text: string }[] };
      const indopak = JSON.parse(readFileSync(path.join(dataDir, "arabic-indopak", `${surah}.json`), "utf8")) as IndopakSurahFile;
      expect(indopak.ayat).toHaveLength(uthmani.ayat.length);
      indopak.ayat.forEach((ayah, index) => {
        expect(ayah.words.length, `${surah}:${ayah.ayah}`).toBe(uthmani.ayat[index].text.split(/\s+/).filter(Boolean).length);
      });
    }
  });
});
