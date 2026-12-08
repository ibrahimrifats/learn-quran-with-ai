/**
 * Builds the page map of the Madani mushaf (604 pages, Hafs) from quran.com,
 * the source the IndoPak text and word data already come from, once:
 *
 *   pnpm data:mushaf
 *
 * Output: public/quran/mushaf/madani-604.json (see src/types/mushaf.ts).
 * The build stops unless every ayah has a page, the pages run 1–604 without
 * a gap, and there are exactly 30 juz and 60 hizb.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { MushafPagesFile } from "../src/types/mushaf.ts";

const API = "https://api.qurancdn.com/api/qdc/verses/by_chapter";
const OUT = path.resolve("public/quran/mushaf/madani-604.json");
const SURAH_COUNT = 114;
const PAGE_COUNT = 604;

interface ApiVerse {
  verse_number: number;
  page_number: number;
  juz_number: number;
  hizb_number: number;
}

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const response = await fetch(url);
  if (response.ok) return (await response.json()) as T;
  if (attempt < 4 && response.status >= 500) return fetchJson(url, attempt + 1);
  throw new Error(`${url}: HTTP ${response.status}`);
}

async function surahVerses(surah: number) {
  const verses: ApiVerse[] = [];
  for (let page: number | null = 1; page; ) {
    const data: { verses: ApiVerse[]; pagination: { next_page: number | null } } = await fetchJson(
      `${API}/${surah}?per_page=50&page=${page}&fields=page_number,juz_number,hizb_number`,
    );
    verses.push(...data.verses);
    page = data.pagination.next_page;
  }
  return verses.sort((a, b) => a.verse_number - b.verse_number);
}

async function main() {
  const ayahPages: number[][] = [];
  const pageStarts: [number, number][] = [];
  const juzStartPages: number[] = [];
  const hizbStartPages: number[] = [];

  for (let surah = 1; surah <= SURAH_COUNT; surah++) {
    const verses = await surahVerses(surah);
    ayahPages.push(verses.map((verse) => verse.page_number));
    for (const verse of verses) {
      if (!pageStarts[verse.page_number - 1]) pageStarts[verse.page_number - 1] = [surah, verse.verse_number];
      if (!juzStartPages[verse.juz_number - 1]) juzStartPages[verse.juz_number - 1] = verse.page_number;
      if (!hizbStartPages[verse.hizb_number - 1]) hizbStartPages[verse.hizb_number - 1] = verse.page_number;
    }
    process.stdout.write(`${surah} `);
  }
  console.log();

  // A page with no ayah starting on it (an ayah spanning a whole page) keeps the previous page's start.
  for (let page = 1; page <= PAGE_COUNT; page++) {
    if (!pageStarts[page - 1]) {
      if (page === 1) throw new Error("Page 1 has no ayah");
      pageStarts[page - 1] = pageStarts[page - 2];
    }
  }
  const maxPage = Math.max(...ayahPages.flat());
  if (maxPage !== PAGE_COUNT || pageStarts.length !== PAGE_COUNT) throw new Error(`Expected ${PAGE_COUNT} pages, got ${maxPage}`);
  if (juzStartPages.length !== 30 || hizbStartPages.length !== 60 || juzStartPages.includes(undefined as never)) {
    throw new Error("Expected 30 juz and 60 hizb");
  }

  const file: MushafPagesFile = {
    edition: "madani-604",
    pageCount: PAGE_COUNT,
    source: { name: "Quran.com", api: API, retrievedAt: new Date().toISOString().slice(0, 10) },
    ayahPages,
    pageStarts,
    juzStartPages,
    hizbStartPages,
  };
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(file));
  console.log(`Mushaf pages: ${PAGE_COUNT} pages, ${ayahPages.flat().length} ayat`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
