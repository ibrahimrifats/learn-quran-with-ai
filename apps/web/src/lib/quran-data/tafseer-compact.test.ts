import { describe, expect, it } from "vitest";

import type { Tafseer } from "@/types/quran";

import { compactTafseer, tafseerByAyah } from "./tafseer-compact";

const entry = (ayahNumber: number, paragraphs: string[]): Tafseer => ({
  ayahNumber,
  languageCode: "en",
  sourceName: "Ibn Kathir",
  sourceDescription: null,
  paragraphs,
});

describe("compactTafseer", () => {
  it("merges consecutive ayat that share one commentary", () => {
    const shared = ["About ayat 6 and 7"];
    const ranges = compactTafseer([entry(5, ["Five"]), entry(6, shared), entry(7, [...shared]), entry(8, ["Eight"])]);

    expect(ranges.map(({ ayahFrom, ayahTo }) => [ayahFrom, ayahTo])).toEqual([
      [5, 5],
      [6, 7],
      [8, 8],
    ]);
  });

  it("does not merge across a gap", () => {
    const ranges = compactTafseer([entry(1, ["Same"]), entry(3, ["Same"])]);
    expect(ranges).toHaveLength(2);
  });

  it("round-trips through tafseerByAyah", () => {
    const list = [entry(1, ["A"]), entry(2, ["B"]), entry(3, ["B"])];
    const byAyah = tafseerByAyah(compactTafseer(list));

    expect([...byAyah.values()]).toEqual(list);
  });
});
