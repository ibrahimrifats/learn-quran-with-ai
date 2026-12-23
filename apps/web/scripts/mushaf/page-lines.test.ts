import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { MushafLinesFile, MushafPagesFile } from "../../src/types/mushaf.ts";
import type { ArabicSurahFile } from "../../src/types/translation.ts";

import { BASMALA_LINE, buildPageLines, fillLines, SURAH_LINE, TEXT_LINE } from "./page-lines.ts";

const DATA = path.resolve("public/quran");
const read = <T>(file: string) => JSON.parse(readFileSync(path.join(DATA, file), "utf8")) as T;

describe("fillLines", () => {
  it("gives a sign or half word its neighbour's line", () => {
    expect(fillLines([null, "a", null, "b"])).toEqual(["a", "a", "a", "b"]);
    expect(fillLines([null, null])).toBeNull();
  });
});

describe("buildPageLines", () => {
  it("refuses a page with an unexplained blank line", () => {
    expect(() => buildPageLines([{ surah: 2, ayah: 6, word: 1, page: 3, line: 2 }], 3)).toThrow("Page 3");
  });

  it("refuses words that go back a line", () => {
    const token = { surah: 1, ayah: 1, page: 1 };
    expect(() => buildPageLines([{ ...token, word: 1, line: 3 }, { ...token, word: 2, line: 2 }], 1)).toThrow("back a line");
  });
});

describe("madani-604-lines.json", () => {
  const { pages } = read<MushafLinesFile>("mushaf/madani-604-lines.json");
  const lines = pages.flat();

  it("has 604 pages of 15 lines after the two opening pages", () => {
    expect(pages).toHaveLength(604);
    expect(pages.slice(2).every((page) => page.length === 15)).toBe(true);
  });

  it("holds every word of the Quran text exactly once and in order", () => {
    const words = new Map<string, number>();
    const expected: string[] = [];
    for (let surah = 1; surah <= 114; surah++) {
      for (const { ayah, text } of read<ArabicSurahFile>(`arabic/${surah}.json`).ayat) {
        const count = text.split(" ").length;
        words.set(`${surah}:${ayah}`, count);
        for (let word = 1; word <= count; word++) expected.push(`${surah}:${ayah}:${word}`);
      }
    }
    const actual: string[] = [];
    for (const [kind, surah, ayah, word, toSurah, toAyah, toWord] of lines) {
      if (kind !== TEXT_LINE) continue;
      expect(toSurah).toBe(surah);
      for (let a = ayah; a <= toAyah; a++) {
        const last = a === toAyah ? toWord : words.get(`${surah}:${a}`)!;
        for (let w = a === ayah ? word : 1; w <= last; w++) actual.push(`${surah}:${a}:${w}`);
      }
    }
    expect(actual).toEqual(expected);
  });

  it("has 114 banners and 112 basmalas", () => {
    expect(lines.filter(([kind]) => kind === SURAH_LINE).map(([, surah]) => surah)).toEqual(Array.from({ length: 114 }, (_, i) => i + 1));
    expect(lines.filter(([kind]) => kind === BASMALA_LINE)).toHaveLength(112);
  });

  it("starts every ayah on the page the page map says", () => {
    const { ayahPages } = read<MushafPagesFile>("mushaf/madani-604.json");
    pages.forEach((page, index) => {
      for (const [kind, surah, ayah, word, , toAyah] of page) {
        if (kind !== TEXT_LINE) continue;
        for (let a = word === 1 ? ayah : ayah + 1; a <= toAyah; a++) expect(ayahPages[surah - 1][a - 1]).toBe(index + 1);
      }
    });
  });
});
