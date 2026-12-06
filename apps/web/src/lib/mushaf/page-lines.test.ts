import { describe, expect, it } from "vitest";

import { buildPageLines, headerLinesFor, pageProblems, type SourceWord } from "./page-lines";

const word = (surah: number, ayah: number, position: number, line: number, isAyahEnd = false): SourceWord => ({
  surah,
  ayah,
  position,
  isAyahEnd,
  line,
  glyph: `${surah}:${ayah}:${position}`,
});

describe("headerLinesFor", () => {
  it("gives a basmalah line to every surah but Al-Fatihah and At-Tawbah", () => {
    expect(headerLinesFor(2)).toEqual(["surah-name", "basmalah"]);
    expect(headerLinesFor(1)).toEqual(["surah-name"]);
    expect(headerLinesFor(9)).toEqual(["surah-name"]);
  });
});

describe("buildPageLines", () => {
  it("fills the lines above a surah that starts mid-page", () => {
    const words = [word(2, 286, 1, 1), word(2, 286, 2, 1, true), word(3, 1, 1, 4), word(3, 1, 2, 4, true)];
    const lines = buildPageLines(50, words, 15, null);

    expect(lines.map((line) => [line.line, line.type])).toEqual([
      [1, "text"],
      [2, "surah-name"],
      [3, "basmalah"],
      [4, "text"],
    ]);
  });

  it("puts the header of a surah starting on the next page at the bottom of this one", () => {
    const words = [word(8, 75, 1, 13)];
    const lines = buildPageLines(186, words, 15, word(9, 1, 1, 1));

    expect(lines.at(-1)).toEqual({ line: 15, type: "surah-name", surah: 9 });
  });

  it("splits a header across pages when only part of it fits on the next page", () => {
    const lines = buildPageLines(100, [word(4, 176, 1, 14)], 15, word(5, 1, 1, 2));
    expect(lines.at(-1)).toEqual({ line: 15, type: "surah-name", surah: 5 });
  });

  it("numbers the opening pages from 1, header first", () => {
    const words = [word(2, 1, 1, 10), word(2, 1, 2, 10, true), word(2, 2, 1, 11)];
    const lines = buildPageLines(2, words, 15, null);

    expect(lines.map((line) => line.type)).toEqual(["surah-name", "basmalah", "text", "text"]);
    expect(lines.map((line) => line.line)).toEqual([1, 2, 3, 4]);
  });

  it("keeps words in reading order within a line", () => {
    const lines = buildPageLines(10, [word(2, 5, 2, 3), word(2, 5, 1, 3)], 15, null);
    const text = lines[0];
    expect(text.type === "text" && text.words.map((item) => item[2])).toEqual([1, 2]);
  });
});

describe("pageProblems", () => {
  it("accepts a normal page and flags broken ones", () => {
    expect(pageProblems(3, [{ line: 1, type: "basmalah" }, { line: 2, type: "text", words: [] }], 15)).toEqual([]);
    expect(pageProblems(3, [{ line: 1, type: "basmalah" }], 15)).toEqual(["page 3: no text"]);
    expect(pageProblems(3, [{ line: 16, type: "text", words: [] }], 15)).toEqual(["page 3: line out of 1..15"]);
  });
});
