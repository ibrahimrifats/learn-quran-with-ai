/**
 * Converts QuranEnc CSV exports into small per-surah JSON files that the
 * server can load on demand.
 *
 *   pnpm data:translations <path-to-csv-folder>
 *
 * Output (default `public/quran/`):
 *   manifest.json                     which translations exist
 *   arabic/{surah}.json               Arabic text, stored once
 *   translations/{id}/{surah}.json    one translation of one surah
 *
 * The Arabic column is identical in every CSV, so it is written once
 * instead of 77 times. The output folder is deleted and rebuilt on every
 * run, so running the script twice gives the same result (idempotent).
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { SUPPORTED_LOCALE_CODES } from "../src/config/languages.ts";
import type {
  ArabicSurahFile,
  TranslatedAyah,
  TranslationInfo,
  TranslationManifest,
  TranslationSurahFile,
} from "../src/types/translation.ts";
import { LANGUAGE_CODE_BY_FILE_PREFIX } from "./translations/language-codes.ts";
import { csvToRecords } from "./translations/parse-csv.ts";

const SURAH_COUNT = 114;
const AYAH_COUNT = 6236;

// The Arabic text is taken from this file; the others are checked against it.
const ARABIC_REFERENCE_ID = "english_saheeh";

interface ParsedAyah {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  footnotes: string;
}

function parseAyat(csvText: string, fileName: string): ParsedAyah[] {
  return csvToRecords(csvText).map((record, row) => {
    const surah = Number(record.sura);
    const ayah = Number(record.aya);

    // Reject bad rows here so a broken export can never reach the site.
    if (!Number.isInteger(surah) || surah < 1 || surah > SURAH_COUNT || !Number.isInteger(ayah) || ayah < 1) {
      throw new Error(`${fileName}: invalid sura/aya on data row ${row + 1}`);
    }

    return {
      surah,
      ayah,
      arabic: record.arabic.trim(),
      translation: record.translation.trim(),
      footnotes: record.footnotes.trim(),
    };
  });
}

/** Map from surah number to its ayat, in order. */
function groupBySurah(ayat: ParsedAyah[]): Map<number, ParsedAyah[]> {
  const bySurah = new Map<number, ParsedAyah[]>();
  for (const ayah of ayat) {
    const list = bySurah.get(ayah.surah) ?? [];
    list.push(ayah);
    bySurah.set(ayah.surah, list);
  }
  for (const list of bySurah.values()) list.sort((a, b) => a.ayah - b.ayah);
  return bySurah;
}

async function writeJson(filePath: string, data: unknown) {
  await mkdir(path.dirname(filePath), { recursive: true });
  // No pretty-printing: these files are for machines and must stay small.
  await writeFile(filePath, JSON.stringify(data));
}

// Some translations (french_montada, spanish_garcia, …) start each ayah with
// its own number: "2. Voici le Livre". The UI already shows the number.
const LEADING_AYAH_NUMBER = /^(\d+)\.\s+/;

function stripLeadingAyahNumber(text: string, ayahNumber: number) {
  const match = LEADING_AYAH_NUMBER.exec(text);
  // Only strip when it is this ayah's number, never a number that is content.
  return match && Number(match[1]) === ayahNumber ? text.slice(match[0].length) : text;
}

function toTranslatedAyah(ayah: ParsedAyah): TranslatedAyah {
  const text = stripLeadingAyahNumber(ayah.translation, ayah.ayah);
  return ayah.footnotes ? { ayah: ayah.ayah, text, footnotes: ayah.footnotes } : { ayah: ayah.ayah, text };
}

async function writeTranslation(outDir: string, id: string, bySurah: Map<number, ParsedAyah[]>) {
  await Promise.all(
    [...bySurah].map(([surah, ayat]) => {
      const file: TranslationSurahFile = { translationId: id, surah, ayat: ayat.map(toTranslatedAyah) };
      return writeJson(path.join(outDir, "translations", id, `${surah}.json`), file);
    }),
  );
}

async function writeArabic(outDir: string, bySurah: Map<number, ParsedAyah[]>) {
  await Promise.all(
    [...bySurah].map(([surah, ayat]) => {
      const file: ArabicSurahFile = { surah, ayat: ayat.map((a) => ({ ayah: a.ayah, text: a.arabic })) };
      return writeJson(path.join(outDir, "arabic", `${surah}.json`), file);
    }),
  );
}

function countArabicMismatches(reference: ParsedAyah[], other: ParsedAyah[]) {
  const referenceText = new Map(reference.map((a) => [`${a.surah}:${a.ayah}`, a.arabic]));
  return other.filter((a) => referenceText.get(`${a.surah}:${a.ayah}`) !== a.arabic).length;
}

async function main() {
  const sourceDir = process.argv[2] ?? process.env.TRANSLATIONS_SOURCE_DIR;
  if (!sourceDir) {
    console.error("Usage: pnpm data:translations <path-to-csv-folder>");
    process.exit(1);
  }

  const outDir = path.resolve(process.argv[3] ?? "public/quran");
  const referenceFile = `${ARABIC_REFERENCE_ID}.csv`;
  const fileNames = (await readdir(sourceDir))
    .filter((name) => name.endsWith(".csv"))
    .sort((a, b) => Number(b === referenceFile) - Number(a === referenceFile) || a.localeCompare(b));

  if (fileNames[0] !== referenceFile) throw new Error(`${referenceFile} is required for the Arabic text`);

  const warnings: string[] = [];

  await rm(outDir, { recursive: true, force: true });

  const translations: TranslationInfo[] = [];
  let arabicReference: ParsedAyah[] | null = null;
  const unsupportedCodes = new Set<string>();

  for (const fileName of fileNames) {
    const id = path.basename(fileName, ".csv");
    const prefix = id.split("_")[0];
    const languageCode = LANGUAGE_CODE_BY_FILE_PREFIX[prefix];

    if (!languageCode) {
      throw new Error(`${fileName}: unknown language "${prefix}". Add it to scripts/translations/language-codes.ts`);
    }
    if (!SUPPORTED_LOCALE_CODES.includes(languageCode)) unsupportedCodes.add(languageCode);

    const ayat = parseAyat(await readFile(path.join(sourceDir, fileName), "utf8"), fileName);
    const bySurah = groupBySurah(ayat);

    if (ayat.length !== AYAH_COUNT || bySurah.size !== SURAH_COUNT) {
      warnings.push(`${id}: ${ayat.length} ayat in ${bySurah.size} surahs (expected ${AYAH_COUNT} in ${SURAH_COUNT})`);
    }

    if (!arabicReference) {
      // The reference file is sorted first, so this branch runs exactly once.
      arabicReference = ayat;
      await writeArabic(outDir, bySurah);
    } else {
      const mismatches = countArabicMismatches(arabicReference, ayat);
      if (mismatches > 0) warnings.push(`${id}: Arabic differs from ${ARABIC_REFERENCE_ID} in ${mismatches} ayat`);
    }

    await writeTranslation(outDir, id, bySurah);
    translations.push({ id, languageCode, sourceUrl: `https://quranenc.com/en/browse/${id}`, ayahCount: ayat.length });
    console.log(`✓ ${id} (${languageCode})`);
  }

  // No timestamp: the manifest is committed, and an unchanged rerun must not
  // produce a git diff.
  const manifest: TranslationManifest = { surahCount: SURAH_COUNT, translations };
  await writeJson(path.join(outDir, "manifest.json"), manifest);

  console.log(`\nWrote ${translations.length} translations to ${outDir}`);
  if (unsupportedCodes.size > 0) {
    console.log(`Not in SUPPORTED_LANGUAGES yet (converted, but no locale): ${[...unsupportedCodes].join(", ")}`);
  }
  for (const warning of warnings) console.warn(`⚠ ${warning}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
