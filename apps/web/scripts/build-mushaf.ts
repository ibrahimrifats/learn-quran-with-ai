/**
 * Builds the printed-mushaf page data from quran.com, once:
 *
 *   pnpm data:mushaf            # page layouts + index (committed)
 *   pnpm data:mushaf --fonts    # also the font files (git-ignored, ~95 MB)
 *
 * Output, per mushaf, in public/quran/mushaf/{madani,indopak}/:
 *   index.json        page ↔ surah/ayah, juz starts, download size, sources
 *   pages/{n}.json    the lines of page n (see src/types/mushaf.ts)
 *   fonts/            Madani: one font per page (p{n}.woff2). IndoPak: one font.
 *
 * - Madani: the King Fahd Complex 1421H print (QCF V2). Each word is a glyph
 *   in that page's font, so the page looks exactly like print.
 * - IndoPak: the 15-line Qudratullah print, quran.com mushaf 6, in the
 *   IndoPak Nastaleeq text and font.
 *
 * Quran text is never changed (INVARIANT 1): glyphs and text are stored as
 * published. The site then serves everything itself, so readers never call a
 * third party. The maintainer approved reuse on 2026-12-06 (see the change's
 * proposal.md); the sources are credited in index.json and on every page.
 */
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { buildPageLines, pageProblems, type SourceWord } from "../src/lib/mushaf/page-lines.ts";
import type { MushafId, MushafIndex, MushafPage } from "../src/types/mushaf.ts";

const API = "https://api.qurancdn.com/api/qdc/verses/by_page";
const CONCURRENCY = 4;
const LINES_PER_PAGE = 15;
const withFonts = process.argv.includes("--fonts");

interface MushafConfig {
  id: MushafId;
  pageCount: number;
  query: string;
  word: (word: ApiWord) => { page: number; line: number; glyph: string };
  fonts: { url: string; file: string }[];
  source: string;
  fontSource: string;
}

interface ApiWord {
  position: number;
  char_type_name: "word" | "end" | string;
  code_v2?: string;
  v2_page?: number;
  line_v2?: number;
  page_number?: number;
  line_number?: number;
  text_indopak_nastaleeq?: string;
}

interface ApiVerse {
  verse_key: string;
  juz_number: number;
  words: ApiWord[];
}

const MUSHAFS: MushafConfig[] = [
  {
    id: "madani",
    pageCount: 604,
    query: "mushaf=1&word_fields=code_v2,v2_page,line_v2",
    word: (word) => ({ page: word.v2_page ?? 0, line: word.line_v2 ?? 0, glyph: word.code_v2 ?? "" }),
    fonts: Array.from({ length: 604 }, (_, index) => ({
      url: `https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p${index + 1}.woff2`,
      file: `p${index + 1}.woff2`,
    })),
    source: "King Fahd Glorious Qur'an Printing Complex, Madinah Mushaf 1421H (QCF V2), page data via quran.com",
    fontSource: "QCF V2 page fonts, King Fahd Glorious Qur'an Printing Complex",
  },
  {
    id: "indopak",
    pageCount: 610,
    query: "mushaf=6&word_fields=text_indopak_nastaleeq,page_number,line_number",
    word: (word) => ({ page: word.page_number ?? 0, line: word.line_number ?? 0, glyph: word.text_indopak_nastaleeq ?? "" }),
    fonts: [
      {
        url: "https://quran.com/fonts/quran/hafs/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2",
        file: "indopak-nastaleeq.woff2",
      },
    ],
    source: "IndoPak 15-line mushaf (Qudratullah print), quran.com mushaf 6",
    fontSource: "IndoPak Nastaleeq (waqf lazim) font, as used by quran.com",
  },
];

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const response = await fetch(url);
  if (response.ok) return (await response.json()) as T;
  if (attempt < 4 && response.status >= 500) return fetchJson(url, attempt + 1);
  throw new Error(`${url}: HTTP ${response.status}`);
}

/** Runs `task` for 1..count, a few at a time: polite to a free API. */
async function forEachLimited(count: number, task: (n: number) => Promise<void>) {
  let next = 1;
  const worker = async () => {
    while (next <= count) await task(next++);
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
}

async function pageWords(config: MushafConfig, page: number) {
  const url = `${API}/${page}?words=true&per_page=50&fields=juz_number&${config.query}`;
  const { verses } = await fetchJson<{ verses: ApiVerse[] }>(url);

  const words: SourceWord[] = [];
  const juz = new Set<number>();
  for (const verse of verses) {
    const [surah, ayah] = verse.verse_key.split(":").map(Number);
    juz.add(verse.juz_number);
    for (const word of verse.words) {
      const placed = config.word(word);
      // A verse can spill onto the next page: keep only the words printed here.
      if (placed.page !== page) continue;
      if (!placed.glyph) throw new Error(`${config.id} page ${page}: ${verse.verse_key}:${word.position} has no text`);
      words.push({ surah, ayah, position: word.position, isAyahEnd: word.char_type_name === "end", line: placed.line, glyph: placed.glyph });
    }
  }
  return { words, juz: [...juz] };
}

async function downloadFont(url: string, destination: string) {
  try {
    if ((await stat(destination)).size > 0) return;
  } catch {
    // Not there yet.
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
}

async function fontBytes(url: string) {
  const response = await fetch(url, { method: "HEAD" });
  return Number(response.headers.get("content-length") ?? 0);
}

async function build(config: MushafConfig) {
  const outDir = path.resolve("public/quran/mushaf", config.id);
  await rm(path.join(outDir, "pages"), { recursive: true, force: true });
  await mkdir(path.join(outDir, "pages"), { recursive: true });

  console.log(`==> ${config.id}: fetching ${config.pageCount} pages`);
  const pages = new Map<number, { words: SourceWord[]; juz: number[] }>();
  await forEachLimited(config.pageCount, async (page) => {
    pages.set(page, await pageWords(config, page));
    if (page % 100 === 0) console.log(`    page ${page}`);
  });

  const index: MushafIndex = {
    mushaf: config.id,
    pageCount: config.pageCount,
    linesPerPage: LINES_PER_PAGE,
    surahStart: {},
    ayahPage: {},
    juzStart: [],
    downloadBytes: 0,
    source: config.source,
    fontSource: config.fontSource,
  };
  const problems: string[] = [];

  for (let page = 1; page <= config.pageCount; page += 1) {
    const { words, juz } = pages.get(page)!;
    const nextFirst = pages.get(page + 1)?.words.toSorted((a, b) => a.line - b.line)[0] ?? null;
    const lines = buildPageLines(page, words, LINES_PER_PAGE, nextFirst);
    problems.push(...pageProblems(page, lines, LINES_PER_PAGE));

    for (const word of words) {
      const key = `${word.surah}:${word.ayah}`;
      index.ayahPage[key] ??= page;
      if (word.ayah === 1) index.surahStart[String(word.surah)] ??= page;
    }
    for (const number of juz) index.juzStart[number - 1] ??= page;

    const file: MushafPage = { mushaf: config.id, page, lines };
    const json = `${JSON.stringify(file)}\n`;
    index.downloadBytes += Buffer.byteLength(json);
    await writeFile(path.join(outDir, "pages", `${page}.json`), json);
  }

  // Every ayah exactly where our own Arabic text has it (6,236 in all).
  for (let surah = 1; surah <= 114; surah += 1) {
    const arabic = JSON.parse(await readFile(path.resolve(`public/quran/arabic/${surah}.json`), "utf8")) as { ayat: unknown[] };
    for (let ayah = 1; ayah <= arabic.ayat.length; ayah += 1) {
      if (!index.ayahPage[`${surah}:${ayah}`]) problems.push(`${surah}:${ayah} is on no page`);
    }
  }
  if (index.juzStart.length !== 30 || index.juzStart.some((page) => !page)) problems.push("juz starts incomplete");
  if (problems.length > 0) throw new Error(`${config.id}: ${problems.length} problems\n${problems.slice(0, 20).join("\n")}`);

  const fontDir = path.join(outDir, "fonts");
  await mkdir(fontDir, { recursive: true });
  let fontTotal = 0;
  await forEachLimited(config.fonts.length, async (n) => {
    const font = config.fonts[n - 1];
    if (withFonts) await downloadFont(font.url, path.join(fontDir, font.file));
    fontTotal += withFonts ? (await stat(path.join(fontDir, font.file))).size : await fontBytes(font.url);
  });
  index.downloadBytes += fontTotal;

  await writeFile(path.join(outDir, "index.json"), `${JSON.stringify(index)}\n`);
  console.log(`==> ${config.id}: ${config.pageCount} pages, fonts ${(fontTotal / 1e6).toFixed(1)} MB, download ${(index.downloadBytes / 1e6).toFixed(1)} MB`);
}

for (const config of MUSHAFS) await build(config);
