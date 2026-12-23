/**
 * The files the native apps' tests decode (see export-mobile-contract.ts).
 * Shared by the export script and its drift test, so they list the same files.
 */
import path from "node:path";

export const QURAN_DIR = path.resolve("public/quran");
export const FIXTURES_DIR = path.resolve("../../data/contract/fixtures");

export const SURAH_INDEX_FILE = "surahs.json";
export const SURAH_INDEX_VERSION = 1;

/** Paths relative to public/quran. Surah 112 is small and has every kind of data. */
export const CONTRACT_FIXTURES = [
  "app-config.json",
  "manifest.json",
  "surahs.json",
  "surah-names/en.json",
  "arabic/1.json",
  "arabic/112.json",
  "arabic-indopak/112.json",
  "translations/english_saheeh/112.json",
  "timings/112.json",
  "words/manifest.json",
  "words/transliteration/112.json",
  "words/gloss/en/112.json",
  "words/grammar/112.json",
  "audio-sizes.json",
  "media.json",
  "mushaf/madani-604.json",
  "mushaf/madani-604-lines.json",
] as const;
