import { describe, expect, it } from "vitest";

import { MOCK_SURAH_LIST } from "@/data/mock/surah-list";
import { buildSearchIndex } from "@/lib/surah-filters";

import { JUZ_COUNT, JUZ_STARTS, juzRange } from "./juz";
import { parseQuery } from "./parse-query";
import { addRecentSearch, MAX_RECENT_SEARCHES, parseRecentSearches } from "./recent-searches";
import { countResults, findMatch, searchQuran } from "./search-quran";

const surahs = MOCK_SURAH_LIST;
const context = { surahs, index: buildSearchIndex(surahs) };
const ayahCount = (number: number) => surahs[number - 1]?.ayahCount;
const search = (raw: string) => searchQuran(parseQuery(raw, ["para"]), context);

describe("parseQuery", () => {
  it.each([
    ["2:255", { kind: "ayah", surah: 2, ayah: 255 }],
    [" 2 255 ", { kind: "ayah", surah: 2, ayah: 255 }],
    ["36.1", { kind: "ayah", surah: 36, ayah: 1 }],
    ["٢:٢٥٥", { kind: "ayah", surah: 2, ayah: 255 }],
    ["۱۸", { kind: "number", value: 18 }],
    ["18", { kind: "number", value: 18 }],
    ["Juz 30", { kind: "juz", value: 30 }],
    ["juz30", { kind: "juz", value: 30 }],
    ["Para 2", { kind: "juz", value: 2 }],
    ["Al-Kahf", { kind: "text", normalized: "alkahf" }],
    ["   ", { kind: "empty" }],
    ["--", { kind: "empty" }],
  ])("%j", (raw, expected) => {
    expect(parseQuery(raw, ["para"])).toEqual(expected);
  });
});

describe("juz", () => {
  it("has 30 starts in reading order", () => {
    expect(JUZ_COUNT).toBe(30);
    for (let i = 1; i < JUZ_STARTS.length; i += 1) {
      const [s1, a1] = JUZ_STARTS[i - 1]!;
      const [s2, a2] = JUZ_STARTS[i]!;
      expect(s2 > s1 || (s2 === s1 && a2 > a1)).toBe(true);
    }
  });

  // Cross-checks the table against the surah index's own "juz" column.
  it("agrees with the juz each surah starts in", () => {
    const juzOf = (surah: number) => JUZ_STARTS.findLastIndex(([s, a]) => s < surah || (s === surah && a <= 1)) + 1;
    for (const surah of surahs) expect(juzOf(surah.number), surah.nameTransliterated).toBe(surah.juz);
  });

  it("ends each juz the ayah before the next starts", () => {
    expect(juzRange(1, ayahCount)).toMatchObject({ start: { surah: 1, ayah: 1 }, end: { surah: 2, ayah: 141 } });
    expect(juzRange(18, ayahCount)).toMatchObject({ start: { surah: 23, ayah: 1 }, end: { surah: 25, ayah: 20 } });
    expect(juzRange(13, ayahCount)).toMatchObject({ end: { surah: 14, ayah: 52 } });
    expect(juzRange(30, ayahCount)).toMatchObject({ start: { surah: 78, ayah: 1 }, end: { surah: 114, ayah: 6 } });
  });

  it("rejects numbers outside 1–30", () => {
    expect(juzRange(0, ayahCount)).toBeNull();
    expect(juzRange(31, ayahCount)).toBeNull();
  });
});

describe("searchQuran", () => {
  it("finds an ayah and its surah", () => {
    const results = search("2:255");
    expect(results.ayah).toMatchObject({ surah: { number: 2 }, ayah: 255 });
    expect(results.surahs.map((s) => s.number)).toEqual([2]);
  });

  it("keeps the surah but drops an ayah past its end", () => {
    const results = search("1:8");
    expect(results.ayah).toBeNull();
    expect(results.surahs.map((s) => s.number)).toEqual([1]);
  });

  it("gives surah, juz and first ayah for a number", () => {
    const results = search("18");
    expect(results.surahs.map((s) => s.number)).toEqual([18]);
    expect(results.juz.map((j) => j.number)).toEqual([18]);
    expect(results.firstAyahOf?.number).toBe(18);
    expect(countResults(results)).toBe(3);
  });

  it("has no juz above 30 and no surah above 114", () => {
    expect(search("67").juz).toEqual([]);
    expect(countResults(search("115"))).toBe(0);
  });

  it("ranks names that start with the query first", () => {
    const numbers = search("al-mu").surahs.map((s) => s.number);
    expect(numbers.slice(0, 3)).toEqual([23, 58, 60]);
  });

  it("matches meanings and Arabic names", () => {
    expect(search("the cave").surahs.map((s) => s.number)).toContain(18);
    expect(search("الكهف").surahs.map((s) => s.number)).toEqual([18]);
  });

  it("finds nothing for gibberish", () => {
    expect(countResults(search("zzq"))).toBe(0);
  });
});

describe("findMatch", () => {
  it("maps a normalised match back onto the label", () => {
    expect(findMatch("Al-Mu'minun", "almu")).toEqual([0, 5]);
    expect(findMatch("Al-Mu'minun", "muminun")).toEqual([3, 11]);
    expect(findMatch("Al-Kahf", "zz")).toBeNull();
  });
});

describe("recent searches", () => {
  it("adds to the front once, ignoring case", () => {
    expect(addRecentSearch(["Ya-Sin", "al-kahf"], "Al-Kahf")).toEqual(["Al-Kahf", "Ya-Sin"]);
  });

  it("keeps at most the limit", () => {
    let list: string[] = [];
    for (let i = 0; i < 20; i += 1) list = addRecentSearch(list, `q${i}`);
    expect(list).toHaveLength(MAX_RECENT_SEARCHES);
    expect(list[0]).toBe("q19");
  });

  it("drops bad stored values", () => {
    expect(parseRecentSearches("x")).toBeNull();
    expect(parseRecentSearches(["ok", 3, "", "x".repeat(200)])).toEqual(["ok"]);
  });
});
