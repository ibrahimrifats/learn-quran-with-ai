/** Served flag images: public/flags/{code}.svg, copied by `pnpm data:flags`. */
export const FLAGS_PATH = "/flags";

const REGIONAL_INDICATOR_A = 0x1f1e6;

/**
 * "🇬🇭" → "gh". A flag emoji is two regional-indicator letters, so the
 * country code is read straight from it and languages.ts stays the one
 * source of truth. Anything else (🌐) → null.
 */
export function flagCountryCode(flag: string): string | null {
  const letters = Array.from(flag, (char) => (char.codePointAt(0) ?? 0) - REGIONAL_INDICATOR_A);
  if (letters.length !== 2 || letters.some((offset) => offset < 0 || offset > 25)) return null;
  return String.fromCharCode(...letters.map((offset) => 97 + offset));
}
