import type {
  LeaderboardCountry,
  LeaderboardGenderSplit,
  LeaderboardPopularSurah,
  LeaderboardReferral,
} from "@/types/leaderboard";

/**
 * Fallback community stats when Supabase is not configured or has no aggregate
 * rows yet, plus placeholder data for sections whose tracking is not yet live
 * (Sadaqah Jariyah referrals and Popular Surahs).
 */
export const SAMPLE_TOP_COUNTRIES: readonly Omit<LeaderboardCountry, "sharePercent">[] = [
  { code: "CN", count: 1650 },
  { code: "US", count: 1420 },
  { code: "GB", count: 1180 },
  { code: "BD", count: 1090 },
  { code: "TR", count: 860 },
  { code: "KE", count: 640 },
  { code: "CA", count: 590 },
  { code: "IN", count: 520 },
  { code: "FR", count: 470 },
  { code: "DE", count: 410 },
];

export const SAMPLE_GENDER_SPLIT: LeaderboardGenderSplit = {
  brothersCount: 700,
  sistersCount: 300,
  brothersPercent: 70,
  sistersPercent: 30,
};

export const SAMPLE_REFERRALS: readonly LeaderboardReferral[] = [
  { id: "ref-1", name: "Mohammad", brothersJoined: 20, sistersJoined: 5 },
  { id: "ref-2", name: "Aisha", brothersJoined: 8, sistersJoined: 16 },
  { id: "ref-3", name: "Yusuf", brothersJoined: 14, sistersJoined: 6 },
  { id: "ref-4", name: "Fatimah", brothersJoined: 5, sistersJoined: 12 },
  { id: "ref-5", name: "Ibrahim", brothersJoined: 11, sistersJoined: 4 },
];

export const SAMPLE_POPULAR_SURAHS: readonly LeaderboardPopularSurah[] = [
  { surahNumber: 1, sharePercent: 100, readsCount: 18420 },
  { surahNumber: 67, sharePercent: 84, readsCount: 15480 },
  { surahNumber: 36, sharePercent: 79, readsCount: 14550 },
  { surahNumber: 18, sharePercent: 72, readsCount: 13260 },
  { surahNumber: 55, sharePercent: 64, readsCount: 11790 },
  { surahNumber: 56, sharePercent: 58, readsCount: 10680 },
  { surahNumber: 112, sharePercent: 52, readsCount: 9580 },
  { surahNumber: 2, sharePercent: 47, readsCount: 8660 },
];
