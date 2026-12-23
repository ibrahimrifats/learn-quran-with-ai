import { readFileSync } from "node:fs";
import path from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

import { parsePublishedTranslation } from "./parse-published-translation";
import { publisherFromTitle } from "./publisher";

const NOTES = `"# Test Translation"\n"# Last update: 2025-06-24 16:37:27 (v1.1.2-csv.1)"\n`;
const HEADER = "id,sura,aya,translation,footnotes\n";
let rows: string[] = [];

const csv = (lines: string[]) => NOTES + HEADER + lines.join("\n");
const parse = (lines: string[]) => parsePublishedTranslation(csv(lines), "test");

beforeAll(() => {
  const surahs = Array.from({ length: 114 }, (_, index) => {
    const file = path.join(process.cwd(), "public/quran/arabic", `${index + 1}.json`);
    return (JSON.parse(readFileSync(file, "utf8")) as { ayat: { ayah: number }[] }).ayat;
  });
  rows = surahs.flatMap((ayat, index) => ayat.map(({ ayah }) => `${ayah},${index + 1},${ayah},text,`));
});

describe("parsePublishedTranslation", () => {
  it("reads the version, the ayat and the notes", () => {
    const [, ...rest] = rows;
    const { version, ayahCount, surahs } = parse([`1,1,1,"1. In the name [1]","[1] A ""note"",\nin two lines"`, ...rest]);
    expect({ version, ayahCount }).toEqual({ version: "1.1.2", ayahCount: 6236 });
    expect(surahs[0][0]).toEqual({ ayah: 1, text: "In the name [1]", footnotes: '[1] A "note",\nin two lines' });
    expect(surahs[113]).toHaveLength(6);
  });

  it("keeps a leading number that is not the ayah's own", () => {
    const [, ...rest] = rows;
    expect(parse(["1,1,1,309. years,", ...rest]).surahs[0][0].text).toBe("309. years");
  });

  it("refuses a file with a missing ayah, an empty one, or no version", () => {
    expect(() => parse(rows.filter((_, index) => index !== 3))).toThrow("unexpected ayah 1:5");
    expect(() => parse(rows.slice(0, -1))).toThrow("6235 ayat");
    expect(() => parse(["1,1,1,,", ...rows.slice(1)])).toThrow("1:1 is empty");
    expect(() => parsePublishedTranslation(HEADER + rows.join("\n"), "test")).toThrow("no version");
  });
});

it("takes the publisher from QuranEnc's title", () => {
  expect(publisherFromTitle("Bengali Translation - Rowwad Translation Center")).toBe("Rowwad Translation Center");
  expect(publisherFromTitle("Translation - issued by Noor International Center")).toBe("Noor International Center");
});
