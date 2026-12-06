import { QURAN_DATA_PUBLIC_URL } from "@/config/quran-data";
import { MUSHAF_IDS, type MushafId } from "@/types/mushaf";

/** Pages per mushaf, fixed by the print. Also bounds every page number before it reaches a file path. */
export const MUSHAF_PAGE_COUNT: Record<MushafId, number> = { madani: 604, indopak: 610 };

/** Readers of these interface languages mostly learned on the IndoPak print. */
const INDOPAK_LOCALES = new Set(["bn", "ur", "hi", "as", "pa"]);

export function isMushafId(value: string): value is MushafId {
  return (MUSHAF_IDS as readonly string[]).includes(value);
}

/** Parses a page from a URL segment: a whole number in the mushaf's range, else null. */
export function parseMushafPage(mushaf: MushafId, value: string): number | null {
  if (!/^\d{1,3}$/.test(value)) return null;
  const page = Number(value);
  return page >= 1 && page <= MUSHAF_PAGE_COUNT[mushaf] ? page : null;
}

export function defaultMushafFor(locale: string): MushafId {
  return INDOPAK_LOCALES.has(locale) ? "indopak" : "madani";
}

/** Madani page fonts are one file per page; IndoPak uses one font for the whole mushaf. */
export function mushafFontFile(mushaf: MushafId, page: number) {
  return mushaf === "madani" ? `p${page}.woff2` : "indopak-nastaleeq.woff2";
}

export function mushafFontFamily(mushaf: MushafId, page: number) {
  return mushaf === "madani" ? `noor-mushaf-p${page}` : "noor-mushaf-indopak";
}

/** Served by this site (public/quran) or the Quran data CDN, like every Quran file. */
export function mushafFontUrl(mushaf: MushafId, page: number) {
  return `${QURAN_DATA_PUBLIC_URL}/mushaf/${mushaf}/fonts/${mushafFontFile(mushaf, page)}`;
}
