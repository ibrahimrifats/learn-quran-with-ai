/**
 * Text fitting from the verse-cards spec (§3), identical on every platform:
 * the size shrinks with the square root of the text length, between a
 * template's min and max, so short ayat are large and long ones still fit.
 */

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Harakat, Quranic annotation marks, tatweel and spaces: not counted as letters. */
const NON_LETTERS = /[ؐ-ًؚ-ٰٟۖ-ۭـ\s]/g;

/** Arabic letters only, the measure every template sizes the Arabic by. */
export const countArabicLetters = (arabic: string) => arabic.replace(NON_LETTERS, "").length;

/** max × √(ref / length), rounded and kept within [min, max]. */
export function fitSize(length: number, max: number, min: number, ref: number) {
  return Math.round(clamp(max * Math.sqrt(ref / Math.max(length, 1)), min, max));
}

/** Taller cards have more room: 9:16 gets up to 12% larger text, 1:1 down to 82%. */
export const roomFactor = (height: number) => clamp(height / 1350, 0.82, 1.12);

/** Above this many letters the Arabic is at its minimum: suggest 9:16 or a shorter selection (spec §3). */
export const LONG_AYAH_LETTERS = 220;

/** "94" → "٩٤" for the ayah marker. */
export const toArabicDigits = (value: number | string) => String(value).replace(/[0-9]/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
