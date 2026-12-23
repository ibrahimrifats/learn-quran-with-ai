/**
 * Builds the line breaks of the 604-page Madani mushaf from quran.com, for
 * the phone apps' page view:
 *
 *   pnpm data:mushaf-lines
 *
 * Output: public/quran/mushaf/madani-604-lines.json (see src/types/mushaf.ts).
 * The build stops unless every word of our Arabic text has a line and every
 * line of every page is text, a surah banner or a basmala.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { MushafLinesFile } from "../src/types/mushaf.ts";
import type { ArabicSurahFile } from "../src/types/translation.ts";

import { buildPageLines, fillLines, type PlacedToken } from "./mushaf/page-lines.ts";
import { alignWords } from "./words/align-words.ts";

const API = "https://api.qurancdn.com/api/qdc/verses/by_page";
/** quran.com's id for the King Fahd Complex Hafs edition, 15 lines a page. */
const MUSHAF_ID = 5;
const DATA = path.resolve("public/quran");
const PAGE_COUNT = 604;
const SURAH_COUNT = 114;
const CONCURRENCY = 6;

interface ApiWord {
  char_type_name: string;
  text_uthmani: string;
  page_number: number;
  line_number: number;
}
interface ApiPage {
  verses: { verse_key: string; words: ApiWord[] }[];
  pagination: { next_page: number | null };
}

async function fetchPage(page: number, attempt = 1): Promise<ApiPage> {
  const url = `${API}/${page}?per_page=50&words=true&mushaf=${MUSHAF_ID}&word_fields=line_number,page_number,text_uthmani`;
  const response = await fetch(url);
  if (response.ok) {
    const data = (await response.json()) as ApiPage;
    if (data.pagination.next_page) throw new Error(`Page ${page} has more ayat than one request returns`);
    return data;
  }
  if (attempt < 4 && (response.status === 429 || response.status >= 500)) {
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    return fetchPage(page, attempt + 1);
  }
  throw new Error(`${url}: HTTP ${response.status}`);
}

async function main() {
  const wordsByAyah = new Map<string, ApiWord[]>();
  let next = 1;
  const pages: ApiPage[] = [];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next <= PAGE_COUNT) {
        const page = next++;
        pages[page - 1] = await fetchPage(page);
      }
    }),
  );
  // An ayah that crosses a page is listed on both, each time with that page's words or all of them.
  for (const verse of pages.flatMap((page) => page.verses)) {
    const known = wordsByAyah.get(verse.verse_key) ?? [];
    const seen = new Set(known.map((word) => JSON.stringify(word)));
    wordsByAyah.set(verse.verse_key, [...known, ...verse.words.filter((word) => !seen.has(JSON.stringify(word)))]);
  }

  const tokens: PlacedToken[] = [];
  for (let surah = 1; surah <= SURAH_COUNT; surah++) {
    const file = JSON.parse(await readFile(path.join(DATA, `arabic/${surah}.json`), "utf8")) as ArabicSurahFile;
    for (const { ayah, text } of file.ayat) {
      const source = (wordsByAyah.get(`${surah}:${ayah}`) ?? []).filter((word) => word.char_type_name === "word");
      const aligned = alignWords(
        text.split(" "),
        source.map((word) => ({ uthmani: word.text_uthmani, value: `${word.page_number}:${word.line_number}` })),
      );
      const places = aligned && fillLines(aligned);
      if (!places) throw new Error(`${surah}:${ayah}: words don't line up with our text`);
      places.forEach((place, index) => {
        // Two source words in one of our tokens give "page:line page:line": the token sits where it starts.
        const [page, line] = place.split(" ")[0].split(":").map(Number);
        tokens.push({ surah, ayah, word: index + 1, page, line });
      });
    }
  }

  const file: MushafLinesFile = {
    edition: "madani-604",
    source: { name: "Quran.com", api: API, retrievedAt: new Date().toISOString().slice(0, 10) },
    pages: buildPageLines(tokens, PAGE_COUNT),
  };
  await writeFile(path.join(DATA, "mushaf/madani-604-lines.json"), JSON.stringify(file));
  console.log(`Mushaf lines: ${file.pages.flat().length} lines, ${tokens.length} words`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
