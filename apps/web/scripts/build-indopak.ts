/**
 * Builds the IndoPak script of the Quran text from quran.com, once:
 *
 *   pnpm data:indopak
 *
 * Output: public/quran/arabic-indopak/{surah}.json
 *   { "surah": 1, "ayat": [{ "ayah": 1, "words": ["بِسۡمِ", ...] }, ...] }
 *
 * Words, not whole ayat: each IndoPak word sits at the same index as the word
 * of our Uthmani text (arabic/{surah}.json split on spaces), because
 * recitation marks words by index. The reader only draws these words in the
 * IndoPak font; the recitation keeps working on the Uthmani text. The build
 * stops if any ayah has a different number of words, so a mismatch can never
 * reach readers.
 *
 * Text as published by quran.com (text_indopak_nastaleeq, IndoPak mushaf 6),
 * never changed (INVARIANT 1). The font, public/fonts/indopak-nastaleeq.woff2
 * (84 KB), is the IndoPak Nastaleeq font quran.com uses.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const API = "https://api.qurancdn.com/api/qdc/verses/by_chapter";
const CONCURRENCY = 4;
const OUT_DIR = path.resolve("public/quran/arabic-indopak");
/** Signs printed on their own between words: rub al-hizb (۞) and sajdah (۩). */
const STANDALONE_SIGNS = /^[۞۩]$/;

interface ApiWord {
  char_type_name: string;
  text_indopak_nastaleeq?: string;
  text_uthmani?: string;
}

interface ApiVerse {
  verse_number: number;
  words: ApiWord[];
}

interface ApiPage {
  verses: ApiVerse[];
  pagination: { next_page: number | null };
}

/** One quran.com word in both scripts. */
interface WordPair {
  uthmani: string;
  indopak: string;
}

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const response = await fetch(url);
  if (response.ok) return (await response.json()) as T;
  if (attempt < 4 && response.status >= 500) return fetchJson(url, attempt + 1);
  throw new Error(`${url}: HTTP ${response.status}`);
}

async function fetchVerses(surah: number) {
  const verses: ApiVerse[] = [];
  for (let page: number | null = 1; page; ) {
    const url = `${API}/${surah}?words=true&per_page=50&page=${page}&mushaf=6&word_fields=text_indopak_nastaleeq,text_uthmani`;
    const data: ApiPage = await fetchJson<ApiPage>(url);
    verses.push(...data.verses);
    page = data.pagination.next_page;
  }
  return verses;
}

function wordPairs(verse: ApiVerse): WordPair[] {
  return verse.words
    .filter((word) => word.char_type_name === "word") // "end" is the ayah number: the reader draws its own.
    .map((word) => {
      const pair = { uthmani: (word.text_uthmani ?? "").trim(), indopak: (word.text_indopak_nastaleeq ?? "").trim() };
      if (!pair.indopak) throw new Error(`${verse.verse_number}: a word has no IndoPak text`);
      return pair;
    });
}

/** quran.com sometimes keeps two words in one ("بَعْدَ مَا"): split them where both scripts agree. */
const splitPairs = (pairs: WordPair[]) =>
  pairs.flatMap((pair) => {
    const uthmani = pair.uthmani.split(/\s+/);
    const indopak = pair.indopak.split(/\s+/);
    return uthmani.length === indopak.length ? uthmani.map((part, index) => ({ uthmani: part, indopak: indopak[index] })) : [pair];
  });

/** Letters only (no marks, tatweel or spelling variants of alif and ya): to compare word boundaries, never to show. */
const skeleton = (text: string) =>
  text
    .normalize("NFC")
    .replace(/ى/g, "ي")
    .replace(/ٱ/g, "ا")
    .replace(/[^ء-غف-ي]/g, "");

/**
 * One IndoPak word (or two, kept together) per token of our Uthmani text:
 * 1. same count: index by index (all but a handful of ayat);
 * 2. quran.com's two-word entries split: index by index;
 * 3. our text joins words quran.com keeps apart ("مَالِيَ" = "مَا لِىَ"):
 *    consecutive words are joined until their letters match the token.
 * Null when the words can't be lined up.
 */
function alignToTokens(tokens: string[], rawPairs: WordPair[]): string[] | null {
  const words = tokens.filter((token) => !STANDALONE_SIGNS.test(token));
  const pairs = splitPairs(rawPairs);
  let aligned: string[] | null = null;

  if (words.length === rawPairs.length) {
    aligned = rawPairs.map((pair) => pair.indopak);
  } else if (words.length === pairs.length) {
    aligned = pairs.map((pair) => pair.indopak);
  } else {
    aligned = [];
    let next = 0;
    for (const word of words) {
      const target = skeleton(word);
      let letters = "";
      const parts: string[] = [];
      while (next < pairs.length && letters.length < target.length) {
        letters += skeleton(pairs[next].uthmani);
        parts.push(pairs[next].indopak);
        next += 1;
      }
      if (letters !== target) return null;
      aligned.push(parts.join(" "));
    }
    if (next !== pairs.length) return null;
  }

  // Our text keeps the hizb and sajdah signs (۞ ۩) as their own tokens; quran.com's
  // word list leaves them out. Put the same sign back at the same index.
  tokens.forEach((token, at) => {
    if (STANDALONE_SIGNS.test(token)) aligned.splice(at, 0, token);
  });
  return aligned;
}

async function buildSurah(surah: number) {
  const uthmani = JSON.parse(await readFile(path.resolve(`public/quran/arabic/${surah}.json`), "utf8")) as {
    ayat: { ayah: number; text: string }[];
  };
  const verses = await fetchVerses(surah);
  if (verses.length !== uthmani.ayat.length) throw new Error(`Surah ${surah}: ${verses.length} ayat, expected ${uthmani.ayat.length}`);

  const ayat = verses.map((verse, index) => {
    const expected = uthmani.ayat[index];
    const tokens = expected.text.split(/\s+/).filter(Boolean);
    const words = alignToTokens(tokens, wordPairs(verse));
    if (expected.ayah !== verse.verse_number || !words || words.length !== tokens.length) {
      throw new Error(`${surah}:${verse.verse_number}: the IndoPak words don't line up with the Uthmani text`);
    }
    return { ayah: verse.verse_number, words };
  });

  await writeFile(path.join(OUT_DIR, `${surah}.json`), JSON.stringify({ surah, ayat }));
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  let next = 1;
  const worker = async () => {
    while (next <= 114) {
      const surah = next++;
      await buildSurah(surah);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`IndoPak text written for 114 surahs to ${path.relative(process.cwd(), OUT_DIR)}`);
}

await main();
