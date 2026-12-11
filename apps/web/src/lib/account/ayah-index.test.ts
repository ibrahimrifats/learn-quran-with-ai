import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { ayahIndex, ayahRefIndex, SURAH_OFFSETS, TOTAL_AYAT } from "./ayah-index";

const surahs = JSON.parse(readFileSync(fileURLToPath(new URL("../../../public/quran/surahs.json", import.meta.url)), "utf8"))
  .surahs as { ayahCount: number }[];

describe("ayahIndex", () => {
  it("matches the offsets built from surahs.json", () => {
    let offset = 0;
    surahs.forEach((surah, i) => {
      expect(SURAH_OFFSETS[i]).toBe(offset);
      offset += surah.ayahCount;
    });
    expect(offset).toBe(TOTAL_AYAT);
  });

  it("matches the shared test vectors (same as the SQL function)", () => {
    expect(ayahIndex(1, 1)).toBe(0);
    expect(ayahIndex(1, 7)).toBe(6);
    expect(ayahIndex(2, 1)).toBe(7);
    expect(ayahIndex(2, 255)).toBe(261);
    expect(ayahIndex(114, 6)).toBe(6235);
  });

  it("rejects ayat that do not exist", () => {
    expect(ayahIndex(1, 8)).toBeNull();
    expect(ayahIndex(114, 7)).toBeNull();
    expect(ayahIndex(0, 1)).toBeNull();
    expect(ayahIndex(115, 1)).toBeNull();
    expect(ayahIndex(2, 0)).toBeNull();
    expect(ayahIndex(1.5, 1)).toBeNull();
  });

  it("reads refs", () => {
    expect(ayahRefIndex("2:255")).toBe(261);
    expect(ayahRefIndex("2:255x")).toBeNull();
    expect(ayahRefIndex("")).toBeNull();
  });
});
