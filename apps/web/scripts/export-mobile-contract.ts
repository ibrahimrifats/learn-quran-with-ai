/**
 * Keeps the native apps' data contract (docs/api/mobile-contract.md) in step
 * with the web:
 *
 *   pnpm data:mobile-contract
 *
 * 1. public/quran/surahs.json: the 114 surahs (slug, names, ayah count, juz,
 *    revelation place) as one static file, so an app gets the list without
 *    a database call. Same list as the site's built-in fallback.
 * 2. data/contract/fixtures/: real files copied from public/quran. Both apps
 *    decode these in their unit tests, so a format change in this repo fails
 *    their CI instead of breaking readers. scripts/mobile-contract.test.ts
 *    fails here when a fixture no longer matches the file it was copied from.
 */
import { copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { MOCK_SURAH_LIST } from "../src/data/mock/surah-list.ts";

import { CONTRACT_FIXTURES, FIXTURES_DIR, QURAN_DIR, SURAH_INDEX_FILE, SURAH_INDEX_VERSION } from "./mobile-contract.ts";

async function writeSurahIndex() {
  const body = { version: SURAH_INDEX_VERSION, surahs: MOCK_SURAH_LIST };
  await writeFile(path.join(QURAN_DIR, SURAH_INDEX_FILE), `${JSON.stringify(body)}\n`);
}

async function copyFixtures() {
  await rm(FIXTURES_DIR, { recursive: true, force: true });
  for (const relative of CONTRACT_FIXTURES) {
    const target = path.join(FIXTURES_DIR, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(QURAN_DIR, relative), target);
  }
}

async function main() {
  await writeSurahIndex();
  await copyFixtures();
  console.log(`Wrote ${SURAH_INDEX_FILE} and ${CONTRACT_FIXTURES.length} fixtures to ${FIXTURES_DIR}.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
