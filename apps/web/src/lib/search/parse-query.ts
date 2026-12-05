import { normalizeSearchText } from "@/lib/surah-filters";

/**
 * What a search box value asks for:
 *   "2:255", "2 255", "2.255" → one ayah
 *   "18"                      → surah 18, juz 18 and ayah 18:1
 *   "juz 30" (or the UI's own word for juz) → that juz
 *   anything else             → a name or meaning
 */
export type ParsedQuery =
  | { kind: "empty" }
  | { kind: "ayah"; surah: number; ayah: number }
  | { kind: "number"; value: number }
  | { kind: "juz"; value: number }
  | { kind: "text"; normalized: string };

// Arabic-Indic (٠–٩) and Persian/Urdu (۰–۹) digits read as 0–9, so people can
// type numbers on their own keyboard.
const LOCAL_DIGITS = /[٠-٩۰-۹]/g;

function toAsciiDigits(value: string) {
  return value.replace(LOCAL_DIGITS, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

const AYAH_REF = /^(\d{1,3})\s*[:：.\s]\s*(\d{1,3})$/;
const NUMBER = /^\d{1,3}$/;

/**
 * `juzWords`: words that mean "juz" in the visitor's language, besides the
 * English "juz", e.g. ["para"] or ["পারা"]. Matched case-insensitively.
 */
export function parseQuery(raw: string, juzWords: readonly string[] = []): ParsedQuery {
  const value = toAsciiDigits(raw.trim());
  if (!value) return { kind: "empty" };

  const ayahMatch = AYAH_REF.exec(value);
  if (ayahMatch) return { kind: "ayah", surah: Number(ayahMatch[1]), ayah: Number(ayahMatch[2]) };

  if (NUMBER.test(value)) return { kind: "number", value: Number(value) };

  const lower = value.toLocaleLowerCase();
  for (const word of ["juz", ...juzWords]) {
    const prefix = word.toLocaleLowerCase();
    if (!prefix || !lower.startsWith(prefix)) continue;
    const rest = lower.slice(prefix.length).trim();
    if (NUMBER.test(rest)) return { kind: "juz", value: Number(rest) };
  }

  const normalized = normalizeSearchText(value);
  return normalized ? { kind: "text", normalized } : { kind: "empty" };
}
