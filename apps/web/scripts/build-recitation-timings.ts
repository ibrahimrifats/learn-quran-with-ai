/**
 * Downloads word-by-word recitation timings (Mishari Al-Afasy, murattal) from
 * quran.com's audio API, once, into small committed JSON files:
 *
 *   pnpm data:timings
 *
 * Output: public/quran/timings/{surah}.json (see SurahTimingsFile). The site
 * then serves them itself: cached, offline-capable, and no third-party call
 * when a reader presses play.
 *
 * quran.com measures times on its chapter MP3. Our audio is one EveryAyah
 * file per ayah, cut from the same recording, so times are made relative to
 * each ayah's start (timestamp_from). Checked on 1:1, 1:7, 2:255, 112:1 and
 * 112:4: the cuts differ by at most 65 ms.
 *
 * Quran text is never touched. An ayah whose word count differs from our
 * Arabic text is dropped, so a wrong highlight can never appear.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { SurahTimingsFile, WordTiming } from "../src/types/recitation-timing.ts";

const RECITER_ID = 7;
const RECITER = "alafasy-murattal";
const SOURCE = "quran.com (QuranCDN audio timings, reciter 7)";
const API_URL = "https://api.qurancdn.com/api/qdc/audio/reciters";
const SURAH_COUNT = 114;

interface VerseTiming {
  verse_key: string;
  timestamp_from: number;
  timestamp_to: number;
  segments: number[][];
}

interface ArabicFile {
  ayat: { ayah: number; text: string }[];
}

async function fetchVerseTimings(surah: number): Promise<VerseTiming[]> {
  const response = await fetch(`${API_URL}/${RECITER_ID}/audio_files?chapter=${surah}&segments=true`);
  if (!response.ok) throw new Error(`surah ${surah}: HTTP ${response.status}`);

  const body = (await response.json()) as { audio_files?: { verse_timings?: VerseTiming[] }[] };
  return body.audio_files?.[0]?.verse_timings ?? [];
}

/** The reader's tokens: the same split as splitAyahWords in session-stats.ts. */
async function arabicTokens(surah: number) {
  const file = JSON.parse(await readFile(path.resolve(`public/quran/arabic/${surah}.json`), "utf8")) as ArabicFile;
  return new Map(file.ayat.map((ayah) => [ayah.ayah, ayah.text.split(/\s+/).filter(Boolean)]));
}

/** ۞ (hizb) and ۩ (sajdah) stand alone in the text but are not recited words. */
const isMarker = (token: string) => !/[\u0621-\u064A\u066E-\u06D3\u06FA-\u06FC]/.test(token);

/**
 * Turns quran.com segments ([position, startMs, endMs], 1-based, some
 * malformed) into one [start, end] per token of our text, relative to the
 * ayah. Words with no usable segment borrow the edges of their neighbours.
 * Marker tokens get a zero-length slot at the next word's start, so they are
 * never highlighted but the indices still match the text.
 */
export function toWordTimings(verse: VerseTiming, tokens: string[]): WordTiming[] | null {
  const wordCount = tokens.filter((token) => !isMarker(token)).length;
  const byPosition = new Map<number, WordTiming>();
  const highestPosition = Math.max(0, ...verse.segments.map((segment) => segment[0] ?? 0));

  // quran.com counts the words differently here: the indices would not line up.
  if (highestPosition !== wordCount) return null;

  for (const segment of verse.segments) {
    if (segment.length < 3) continue;

    const [position, start, end] = segment;
    if (position < 1 || !(end >= start)) continue;

    const from = Math.max(0, Math.round(start - verse.timestamp_from));
    byPosition.set(position, [from, Math.max(from, Math.round(end - verse.timestamp_from))]);
  }

  // Too little to trust: better no highlight than a guessed one.
  if (byPosition.size < Math.ceil(wordCount * 0.8)) return null;

  const words: (WordTiming | null)[] = Array.from({ length: wordCount }, (_, index) => byPosition.get(index + 1) ?? null);

  const filled = words.map((timing, index): WordTiming => {
    if (timing) return timing;

    const previousEnd = words.slice(0, index).findLast(Boolean)?.[1] ?? 0;
    const nextStart = words.slice(index + 1).find(Boolean)?.[0] ?? previousEnd;
    return [previousEnd, Math.max(previousEnd, nextStart)];
  });

  let wordIndex = 0;
  return tokens.map((token): WordTiming => {
    if (!isMarker(token)) return filled[wordIndex++];

    const at = filled[wordIndex]?.[0] ?? filled[wordIndex - 1]?.[1] ?? 0;
    return [at, at];
  });
}

/**
 * One ayah per line: readable in an editor and in git diffs, and only ~1 byte
 * per ayah larger than minified JSON (gzip removes most of that anyway).
 */
export function formatTimingsFile(file: SurahTimingsFile) {
  const ayat = Object.entries(file.ayat).map(([ayah, words]) => `    "${ayah}": ${JSON.stringify(words)}`);

  return [
    "{",
    `  "reciter": ${JSON.stringify(file.reciter)},`,
    `  "source": ${JSON.stringify(file.source)},`,
    `  "ayat": {`,
    ayat.join(",\n"),
    "  }",
    "}",
    "",
  ].join("\n");
}

async function main() {
  const outDir = path.resolve("public/quran/timings");
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  let kept = 0;
  let dropped = 0;

  // One surah at a time: polite to a free API.
  for (let surah = 1; surah <= SURAH_COUNT; surah += 1) {
    const [verses, tokensByAyah] = await Promise.all([fetchVerseTimings(surah), arabicTokens(surah)]);
    const file: SurahTimingsFile = { reciter: RECITER, source: SOURCE, ayat: {} };

    for (const verse of verses) {
      const ayah = Number(verse.verse_key.split(":")[1]);
      const tokens = tokensByAyah.get(ayah);
      const words = tokens ? toWordTimings(verse, tokens) : null;

      if (words) {
        file.ayat[ayah] = words;
        kept += 1;
      } else {
        dropped += 1;
        console.warn(`skipped ${verse.verse_key}: timings do not match the text`);
      }
    }

    await writeFile(path.join(outDir, `${surah}.json`), formatTimingsFile(file));
  }

  console.log(`Wrote ${SURAH_COUNT} files: ${kept} ayat timed, ${dropped} skipped.`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
