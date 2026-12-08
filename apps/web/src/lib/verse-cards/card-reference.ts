/**
 * "94:5" in the page address (?ref=94:5) → surah and ayah, checked against
 * the surah's length. Anything else is null, so a hand-edited address can
 * only ever select a real ayah.
 */
export function parseCardReference(raw: string | null, ayahCount: (surah: number) => number | undefined) {
  const match = raw?.trim().match(/^(\d{1,3}):(\d{1,3})$/);
  if (!match) return null;
  const surah = Number(match[1]);
  const ayah = Number(match[2]);
  const count = ayahCount(surah);
  return count && ayah >= 1 && ayah <= count ? { surah, ayah } : null;
}
