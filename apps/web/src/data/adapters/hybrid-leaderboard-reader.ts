import { COUNTRY_CODES, type CountryCode } from "@/config/countries";
import {
  SAMPLE_GENDER_SPLIT,
  SAMPLE_POPULAR_SURAHS,
  SAMPLE_REFERRALS,
  SAMPLE_TOP_COUNTRIES,
} from "@/data/mock/leaderboard";
import type { LeaderboardReader } from "@/data/ports/leaderboard-ports";
import type { RawPublicLeaderboardStats } from "@/lib/leaderboard/leaderboard-source";
import type {
  LeaderboardCountry,
  LeaderboardGenderSplit,
  LeaderboardPopularSurah,
  LeaderboardReferral,
  LeaderboardSnapshot,
} from "@/types/leaderboard";

const TOP_COUNTRY_LIMIT = 10;
const VALID_COUNTRY_CODES = new Set<string>(COUNTRY_CODES);

function isCountryCode(value: string): value is CountryCode {
  return VALID_COUNTRY_CODES.has(value);
}

/**
 * Normalises a list of country counts into the top 10, sorted descending,
 * with `sharePercent` relative to the highest country (for progress bars) or
 * total attributed readers. Here `sharePercent` is each country's share of
 * the listed total (0–100, rounded to 1 decimal place for precision).
 */
export function buildTopCountries(
  rows: readonly { code: string; count: number }[],
): LeaderboardCountry[] {
  const cleaned = rows
    .map((row) => ({ code: row.code.toUpperCase(), count: Math.max(0, Math.floor(row.count)) }))
    .filter((row): row is { code: CountryCode; count: number } => isCountryCode(row.code) && row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, TOP_COUNTRY_LIMIT);

  const total = cleaned.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) return [];

  return cleaned.map((row) => ({
    code: row.code,
    count: row.count,
    sharePercent: Math.round((row.count / total) * 1000) / 10,
  }));
}

export function buildGenderSplit(male: number, female: number): LeaderboardGenderSplit | null {
  const brothersCount = Math.max(0, Math.floor(male));
  const sistersCount = Math.max(0, Math.floor(female));
  const total = brothersCount + sistersCount;
  if (total === 0) return null;

  const brothersPercent = Math.round((brothersCount / total) * 100);
  return {
    brothersCount,
    sistersCount,
    brothersPercent,
    sistersPercent: 100 - brothersPercent,
  };
}

export interface HybridLeaderboardDeps {
  loadLiveAudience: () => Promise<RawPublicLeaderboardStats | null>;
  referrals?: readonly LeaderboardReferral[];
  popularSurahs?: readonly LeaderboardPopularSurah[];
}

/**
 * Combines live cached Supabase audience stats (top 10 countries and
 * brothers/sisters split) with placeholder data for referrals and popular
 * surahs until their tracking tables exist. Falls back to sample audience
 * data when Supabase is unavailable or has no rows yet.
 */
export class HybridLeaderboardReader implements LeaderboardReader {
  private readonly loadLiveAudience: () => Promise<RawPublicLeaderboardStats | null>;
  private readonly referrals: readonly LeaderboardReferral[];
  private readonly popularSurahs: readonly LeaderboardPopularSurah[];

  constructor({
    loadLiveAudience,
    referrals = SAMPLE_REFERRALS,
    popularSurahs = SAMPLE_POPULAR_SURAHS,
  }: HybridLeaderboardDeps) {
    this.loadLiveAudience = loadLiveAudience;
    this.referrals = referrals;
    this.popularSurahs = popularSurahs;
  }

  async getSnapshot(): Promise<LeaderboardSnapshot> {
    const live = await this.loadLiveAudience();
    const liveCountries = live ? buildTopCountries(live.countries) : [];
    const liveGender = live ? buildGenderSplit(live.genders.male, live.genders.female) : null;

    const hasLiveCountries = liveCountries.length > 0;
    const hasLiveGender = liveGender !== null;

    return {
      topCountries: hasLiveCountries ? liveCountries : buildTopCountries(SAMPLE_TOP_COUNTRIES),
      genderSplit: hasLiveGender ? liveGender : SAMPLE_GENDER_SPLIT,
      referrals: [...this.referrals],
      popularSurahs: [...this.popularSurahs],
      isLiveAudience: hasLiveCountries || hasLiveGender,
    };
  }
}
