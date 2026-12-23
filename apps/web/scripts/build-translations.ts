/**
 * Brings the translations up to date with QuranEnc.com:
 *
 *   pnpm data:translations                 download the latest files, then convert
 *   pnpm data:translations <csv-folder>    convert files downloaded before
 *
 * Run it before each release: QuranEnc lets us use the texts as long as we
 * show the latest version, unchanged, with its source and version.
 *
 * Output in public/quran:
 *   manifest.json                     which translations exist, who made them, which version
 *   translations/{id}/{surah}.json    one translation of one surah
 *
 * Only these are written. The Arabic text and every other file stay as they
 * are. Every file is checked before the first one is written, so a broken
 * download changes nothing, and running twice gives the same result.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { TranslationInfo, TranslationManifest, TranslationSurahFile } from "../src/types/translation.ts";
import { LANGUAGE_CODE_BY_FILE_PREFIX } from "./translations/language-codes.ts";
import { parsePublishedTranslation, type PublishedTranslation } from "./translations/parse-published-translation.ts";
import { publisherFromTitle } from "./translations/publisher.ts";

const LIST_URL = "https://quranenc.com/api/v1/translations/list";
const DOWNLOAD_HOST = "https://quranenc.com/";
const DOWNLOAD_CONCURRENCY = 4;
const OUT_DIR = path.resolve("public/quran");

// First in the manifest, so it is the default and the fallback for English.
const FIRST_ID = "english_saheeh";

interface ListedTranslation {
  key: string;
  title: string;
  version: string;
  csv_url: string;
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response;
}

async function readCsv(item: ListedTranslation, folder: string | undefined): Promise<string> {
  if (folder) return readFile(path.join(folder, `${item.key}.csv`), "utf8");
  if (!item.csv_url.startsWith(DOWNLOAD_HOST)) throw new Error(`${item.key}: unexpected address ${item.csv_url}`);
  return (await fetchOk(item.csv_url)).text();
}

/** Runs `work` over the items, a few at a time, keeping their order. */
async function mapPooled<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index]);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

async function writeTranslation(id: string, publisher: string, published: PublishedTranslation) {
  const folder = path.join(OUT_DIR, "translations", id);
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
  await Promise.all(
    published.surahs.map((ayat, index) => {
      const file: TranslationSurahFile = {
        translationId: id,
        publisher,
        version: published.version,
        surah: index + 1,
        ayat,
      };
      // No pretty-printing: these files are for machines and must stay small.
      return writeFile(path.join(folder, `${index + 1}.json`), JSON.stringify(file));
    }),
  );
}

async function main() {
  const folder = process.argv[2];
  const listed = ((await (await fetchOk(LIST_URL)).json()) as { translations: ListedTranslation[] }).translations;

  const known = listed.filter((item) => {
    // The key becomes a folder name, so anything unusual is refused.
    if (!/^[a-z0-9_]+$/.test(item.key)) throw new Error(`Unexpected translation key "${item.key}"`);
    const isKnown = item.key.split("_")[0] in LANGUAGE_CODE_BY_FILE_PREFIX;
    if (!isKnown) console.warn(`⚠ ${item.key}: new language, add it to scripts/translations/language-codes.ts`);
    return isKnown;
  });
  known.sort((a, b) => Number(b.key === FIRST_ID) - Number(a.key === FIRST_ID) || a.key.localeCompare(b.key));

  const parsed = await mapPooled(known, DOWNLOAD_CONCURRENCY, async (item) =>
    parsePublishedTranslation(await readCsv(item, folder), item.key),
  );

  // A translation QuranEnc no longer lists needs a person's decision, not a silent removal.
  const before = JSON.parse(await readFile(path.join(OUT_DIR, "manifest.json"), "utf8")) as TranslationManifest;
  const missing = before.translations.filter((old) => !known.some((item) => item.key === old.id)).map((old) => old.id);
  if (missing.length > 0) throw new Error(`No longer listed by QuranEnc: ${missing.join(", ")}`);

  const translations: TranslationInfo[] = [];
  for (const [index, item] of known.entries()) {
    const publisher = publisherFromTitle(item.title);
    const { version, ayahCount } = parsed[index];
    await writeTranslation(item.key, publisher, parsed[index]);
    translations.push({
      id: item.key,
      languageCode: LANGUAGE_CODE_BY_FILE_PREFIX[item.key.split("_")[0]],
      publisher,
      version,
      sourceUrl: `https://quranenc.com/en/browse/${item.key}`,
      ayahCount,
    });
    const old = before.translations.find((entry) => entry.id === item.key)?.version;
    if (old !== version) console.log(`✓ ${item.key} ${old ?? "?"} → ${version}`);
  }

  const manifest: TranslationManifest = { surahCount: 114, translations };
  await writeFile(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest));
  console.log(`\nWrote ${translations.length} translations. Next: pnpm data:mobile-contract, pnpm data:sync, pnpm data:packs.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
