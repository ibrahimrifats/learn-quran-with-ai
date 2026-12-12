import { describe, expect, it } from "vitest";

import { countryCodeToFlag } from "@/components/leaderboard/leaderboard-styles";

import { buildGenderSplit, buildTopCountries, HybridLeaderboardReader } from "./hybrid-leaderboard-reader";

describe("buildTopCountries", () => {
  it("keeps only valid ISO country codes with positive counts, sorted descending, capped at 10", () => {
    const rows = [
      { code: "us", count: 50 },
      { code: "ZZ", count: 999 }, // invalid code
      { code: "BD", count: 0 }, // zero count
      { code: "GB", count: 100 },
      { code: "TR", count: 80 },
      { code: "KE", count: 70 },
      { code: "ID", count: 60 },
      { code: "PK", count: 40 },
      { code: "EG", count: 35 },
      { code: "MY", count: 30 },
      { code: "SA", count: 25 },
      { code: "CA", count: 20 },
      { code: "DE", count: 10 }, // 11th -> dropped
    ];

    const result = buildTopCountries(rows);
    expect(result).toHaveLength(10);
    expect(result[0]).toMatchObject({ code: "GB", count: 100 });
    expect(result.at(-1)).toMatchObject({ code: "CA", count: 20 });
    expect(result.some((item) => item.code === "DE")).toBe(false);
  });

  it("returns an empty list when no valid rows exist", () => {
    expect(buildTopCountries([{ code: "XX", count: 5 }])).toEqual([]);
  });
});

describe("buildGenderSplit", () => {
  it("computes rounded percentages that always sum to 100", () => {
    expect(buildGenderSplit(70, 30)).toEqual({
      brothersCount: 70,
      sistersCount: 30,
      brothersPercent: 70,
      sistersPercent: 30,
    });

    const split = buildGenderSplit(1, 2);
    expect(split).not.toBeNull();
    expect((split?.brothersPercent ?? 0) + (split?.sistersPercent ?? 0)).toBe(100);
  });

  it("returns null when both counts are zero", () => {
    expect(buildGenderSplit(0, 0)).toBeNull();
  });
});

describe("HybridLeaderboardReader", () => {
  it("falls back to sample audience data when live loader returns null", async () => {
    const reader = new HybridLeaderboardReader({ loadLiveAudience: async () => null });
    const snapshot = await reader.getSnapshot();

    expect(snapshot.isLiveAudience).toBe(false);
    expect(snapshot.topCountries).toHaveLength(10);
    expect(snapshot.genderSplit).toEqual({
      brothersCount: 700,
      sistersCount: 300,
      brothersPercent: 70,
      sistersPercent: 30,
    });
    expect(snapshot.referrals.length).toBeGreaterThan(0);
    expect(snapshot.popularSurahs.length).toBeGreaterThan(0);
  });

  it("uses live countries and gender split when Supabase returns aggregate rows", async () => {
    const reader = new HybridLeaderboardReader({
      loadLiveAudience: async () => ({
        countries: [
          { code: "BD", count: 300 },
          { code: "US", count: 100 },
        ],
        genders: { male: 64, female: 36 },
      }),
    });

    const snapshot = await reader.getSnapshot();
    expect(snapshot.isLiveAudience).toBe(true);
    expect(snapshot.topCountries).toEqual([
      { code: "BD", count: 300, sharePercent: 75 },
      { code: "US", count: 100, sharePercent: 25 },
    ]);
    expect(snapshot.genderSplit).toEqual({
      brothersCount: 64,
      sistersCount: 36,
      brothersPercent: 64,
      sistersPercent: 36,
    });
  });
});

describe("countryCodeToFlag", () => {
  it("converts ISO alpha-2 codes to flag emojis and falls back for invalid codes", () => {
    expect(countryCodeToFlag("US")).toBe("🇺🇸");
    expect(countryCodeToFlag("bd")).toBe("🇧🇩");
    expect(countryCodeToFlag("TR")).toBe("🇹🇷");
    expect(countryCodeToFlag("KE")).toBe("🇰🇪");
    expect(countryCodeToFlag("???")).toBe("🌍");
  });
});
