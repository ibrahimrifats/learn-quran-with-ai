import type { TranslatedAyah } from "../../src/types/translation.ts";
import { parseCsv } from "./parse-csv.ts";

const SURAH_COUNT = 114;
const AYAH_COUNT = 6236;

/** One QuranEnc CSV file: its version, and its ayat by surah (index 0 = surah 1). */
export interface PublishedTranslation {
  version: string;
  ayahCount: number;
  surahs: TranslatedAyah[][];
}

// "# Last update: 2025-06-24 16:37:27 (v1.1.2-csv.1)" in the notes above the table.
const VERSION = /\(v(\d+(?:\.\d+)*)-csv/;
const HEADER = ["id", "sura", "aya", "translation", "footnotes"];

// Some translations (french_montada, spanish_garcia, …) start each ayah with
// its own number: "2. Voici le Livre". The UI already shows the number.
const LEADING_AYAH_NUMBER = /^(\d+)\.\s+/;

function withoutOwnNumber(text: string, ayahNumber: number) {
  const match = LEADING_AYAH_NUMBER.exec(text);
  // Only this ayah's own number, never a number that is content.
  return match && Number(match[1]) === ayahNumber ? text.slice(match[0].length) : text;
}

/** Throws on anything incomplete, so a broken file can never reach readers. */
export function parsePublishedTranslation(csv: string, id: string): PublishedTranslation {
  const rows = parseCsv(csv);
  const headerRow = rows.findIndex((row) => HEADER.every((name, column) => row[column]?.trim() === name));
  if (headerRow < 0) throw new Error(`${id}: the columns ${HEADER.join(", ")} are missing`);

  const version = VERSION.exec(rows.slice(0, headerRow).flat().join("\n"))?.[1];
  if (!version) throw new Error(`${id}: no version in the file's notes`);

  const surahs: TranslatedAyah[][] = Array.from({ length: SURAH_COUNT }, () => []);
  let ayahCount = 0;
  for (const row of rows.slice(headerRow + 1)) {
    if (row.length < 4) continue;
    const surah = Number(row[1]);
    const ayah = Number(row[2]);
    const ayat = surahs[surah - 1];
    // In order and without gaps: each ayah is the next one of its surah.
    if (!ayat || ayah !== ayat.length + 1) throw new Error(`${id}: unexpected ayah ${row[1]}:${row[2]}`);

    const text = withoutOwnNumber(row[3].trim(), ayah);
    if (!text) throw new Error(`${id}: ${surah}:${ayah} is empty`);
    const footnotes = (row[4] ?? "").trim();
    ayat.push(footnotes ? { ayah, text, footnotes } : { ayah, text });
    ayahCount++;
  }
  if (ayahCount !== AYAH_COUNT) throw new Error(`${id}: ${ayahCount} ayat, expected ${AYAH_COUNT}`);
  return { version, ayahCount, surahs };
}
