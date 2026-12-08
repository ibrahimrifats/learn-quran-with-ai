import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { WordDataManifest, WordGrammarFile, WordValuesFile } from "@/types/word";

import { joinTransliteration, resolveGlossLanguage, wordsByAyah } from "./word-data";

const manifest = (codes: string[]): WordDataManifest => ({
  source: { name: "Quran.com", url: "https://quran.com", api: "", retrievedAt: "2026-12-08" },
  transliteration: { languageCode: "en", scheme: "Latin" },
  glosses: codes.map((languageCode) => ({ languageCode, languageName: languageCode, name: languageCode, author: null })),
});

describe("resolveGlossLanguage", () => {
  it("prefers the reader's choice, then the app language, then English", () => {
    const available = manifest(["en", "bn", "ur"]);
    expect(resolveGlossLanguage("ur", "bn", available)).toBe("ur");
    expect(resolveGlossLanguage(null, "bn", available)).toBe("bn");
    expect(resolveGlossLanguage(null, "sw", available)).toBe("en");
  });

  it("never picks a language without data", () => {
    expect(resolveGlossLanguage("fr", "de", manifest(["en"]))).toBe("en");
    expect(resolveGlossLanguage("bn", "bn", null)).toBe("en");
  });
});

describe("wordsByAyah", () => {
  it("keeps the surah's ayah order and leaves a missing ayah empty", () => {
    const file: WordValuesFile = { surah: 1, ayat: [{ ayah: 2, words: ["b"] }, { ayah: 1, words: ["a"] }] };
    expect(wordsByAyah(file, [1, 2, 3])).toEqual([["a"], ["b"], []]);
  });
});

it("joins a transliteration line, skipping gaps", () => {
  expect(joinTransliteration(["bis'mi", null, "l-lahi"])).toBe("bis'mi l-lahi");
});

/** Data integrity of the built files (pnpm data:words): the committed English set and transliteration. */
describe("word data files", () => {
  const dataDir = path.resolve(__dirname, "../../../public/quran");
  const read = <T>(file: string) => JSON.parse(readFileSync(path.join(dataDir, file), "utf8")) as T;

  for (const folder of ["words/gloss/en", "words/transliteration"]) {
    it(`${folder}: one value slot per word of our Arabic text, in every ayah`, () => {
      for (let surah = 1; surah <= 114; surah++) {
        const arabic = read<{ ayat: { ayah: number; text: string }[] }>(`arabic/${surah}.json`);
        const words = read<WordValuesFile>(`${folder}/${surah}.json`);
        expect(words.ayat.map((ayah) => ayah.ayah)).toEqual(arabic.ayat.map((ayah) => ayah.ayah));
        words.ayat.forEach((ayah, index) => {
          const tokens = arabic.ayat[index].text.split(/\s+/);
          expect(ayah.words.length, `${surah}:${ayah.ayah}`).toBe(tokens.length);
          // Only signs, or the rare second token of one source word, may be empty.
          const empty = ayah.words.filter((value, at) => value === null && !/^[۞۩]$/.test(tokens[at]));
          expect(empty.length, `${surah}:${ayah.ayah}`).toBeLessThanOrEqual(1);
        });
      }
    });
  }

  it("credits every gloss language in the manifest", () => {
    const words = read<WordDataManifest>("words/manifest.json");
    expect(words.source.url).toBe("https://quran.com");
    expect(words.glosses.some((gloss) => gloss.languageCode === "en")).toBe(true);
  });
});

describe("word grammar files (pnpm data:grammar, from QUL)", () => {
  const dataDir = path.resolve(__dirname, "../../../public/quran");
  const read = <T>(file: string) => JSON.parse(readFileSync(path.join(dataDir, file), "utf8")) as T;

  it("has one entry per word of our Arabic text, and a root or stem for almost every word", () => {
    let words = 0;
    let described = 0;
    for (let surah = 1; surah <= 114; surah++) {
      const arabic = read<{ ayat: { ayah: number; text: string }[] }>(`arabic/${surah}.json`);
      const grammar = read<WordGrammarFile>(`words/grammar/${surah}.json`);
      grammar.ayat.forEach((ayah, index) => {
        const tokens = arabic.ayat[index].text.split(/\s+/);
        expect(ayah.words.length, `${surah}:${ayah.ayah}`).toBe(tokens.length);
        ayah.words.forEach((entries, at) => {
          if (/^[۞۩]$/.test(tokens[at])) return expect(entries).toBeNull();
          words += 1;
          if (entries?.some((entry) => entry.root || entry.stem)) described += 1;
        });
      });
    }
    expect(described / words).toBeGreaterThan(0.99);
  });
});
