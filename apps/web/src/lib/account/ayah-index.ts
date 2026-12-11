/**
 * Global ayah index: 0 for 1:1 up to 6235 for 114:6. It is the number the
 * server stores ayat by (one bit each), and the iOS and Android apps compute
 * it the same way from surahs.json (fixture: data/contract/fixtures/ayah-index-vectors.json).
 *
 * Hard-coded because the Quran's ayah counts never change, and so the reader
 * code needs no extra file. A test checks it against surahs.json.
 */
export const SURAH_OFFSETS: readonly number[] = [
  0, 7, 293, 493, 669, 789, 954, 1160, 1235, 1364, 1473, 1596, 1707, 1750, 1802, 1901, 2029, 2140, 2250, 2348, 2483,
  2595, 2673, 2791, 2855, 2932, 3159, 3252, 3340, 3409, 3469, 3503, 3533, 3606, 3660, 3705, 3788, 3970, 4058, 4133, 4218,
  4272, 4325, 4414, 4473, 4510, 4545, 4583, 4612, 4630, 4675, 4735, 4784, 4846, 4901, 4979, 5075, 5104, 5126, 5150, 5163,
  5177, 5188, 5199, 5217, 5229, 5241, 5271, 5323, 5375, 5419, 5447, 5475, 5495, 5551, 5591, 5622, 5672, 5712, 5758, 5800,
  5829, 5848, 5884, 5909, 5931, 5948, 5967, 5993, 6023, 6043, 6058, 6079, 6090, 6098, 6106, 6125, 6130, 6138, 6146, 6157,
  6168, 6176, 6179, 6188, 6193, 6197, 6204, 6207, 6213, 6216, 6221, 6225, 6230,
];

export const TOTAL_AYAT = 6236;

/** O(1). Null for a surah or ayah that does not exist. */
export function ayahIndex(surah: number, ayah: number): number | null {
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1) return null;
  const index = SURAH_OFFSETS[surah - 1] + ayah - 1;
  const next = surah === 114 ? TOTAL_AYAT : SURAH_OFFSETS[surah];
  return index < next ? index : null;
}

/** "2:255" → 261. Null for anything that is not a real ayah. */
export function ayahRefIndex(ref: string): number | null {
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(ref);
  return match ? ayahIndex(Number(match[1]), Number(match[2])) : null;
}
