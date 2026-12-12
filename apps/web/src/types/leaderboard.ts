import type { CountryCode } from "@/config/countries";

export interface LeaderboardCountry {
  /** ISO 3166-1 alpha-2 code (e.g. "US", "BD"). Name & flag are derived in UI. */
  code: CountryCode;
  /** Number of readers from this country. */
  count: number;
  /** Percentage of total country-attributed readers (0–100). */
  sharePercent: number;
}

export interface LeaderboardGenderSplit {
  brothersCount: number;
  sistersCount: number;
  /** Rounded integer 0–100. */
  brothersPercent: number;
  /** Rounded integer 0–100 (100 - brothersPercent when total > 0). */
  sistersPercent: number;
}

export interface LeaderboardReferral {
  id: string;
  /** Display name of the referrer (e.g. "Mohammad"). */
  name: string;
  /** Minimum count of brothers who joined from their link (rendered as "20+"). */
  brothersJoined: number;
  /** Count of sisters who joined from their link. */
  sistersJoined: number;
}

export interface LeaderboardPopularSurah {
  /** Surah number (1–114); title, Arabic name and slug come from SurahCatalog. */
  surahNumber: number;
  /** Relative popularity score (0–100) for the progress bar. */
  sharePercent: number;
  /** Reader sessions / opens count (for display). */
  readsCount: number;
}

export interface LeaderboardSnapshot {
  /** Top 10 countries sorted by count descending. */
  topCountries: LeaderboardCountry[];
  genderSplit: LeaderboardGenderSplit;
  referrals: LeaderboardReferral[];
  popularSurahs: LeaderboardPopularSurah[];
  /** True when country & gender numbers came from live Supabase aggregates. */
  isLiveAudience: boolean;
}
