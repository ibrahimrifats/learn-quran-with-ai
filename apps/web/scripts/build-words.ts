/**
 * Builds word-by-word data from quran.com (the source the IndoPak text
 * already comes from), once:
 *
 *   pnpm data:words            every language quran.com has
 *   pnpm data:words en bn      only these
 *
 * Output (public/quran/words/):
 *   manifest.json                   languages, source, retrieval date
 *   transliteration/{surah}.json    Latin transliteration per word
 *   gloss/{lang}/{surah}.json       the word's meaning in that language
 *
 * Each value sits at the same index as the word of our Uthmani text
 * (arabic/{surah}.json split on spaces; see words/align-words.ts). The build
 * stops if any ayah can't be lined up, so a shifted meaning never reaches a
 * reader. Values are stored exactly as published: no machine translation,
 * no AI, nothing filled in (INVARIANT 2). A missing value stays missing.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { WordDataManifest, WordGlossInfo, WordValuesFile } from "../src/types/word.ts";
import { alignWords, type SourceWord } from "./words/align-words.ts";

const API = "https://api.qurancdn.com/api/qdc";
const CONCURRENCY = 4;
const SURAH_COUNT = 114;
const OUT_DIR = path.resolve("public/quran/words");
/** The transliteration quran.com returns with every word (Latin, English scheme). */
const TRANSLITERATION_FROM = "en";

interface ApiWord {
  char_type_name: string;
  text_uthmani?: string;
  translation?: { text: string | null };
  transliteration?: { text: string | null };
}

interface ApiVerse {
  verse_number: number;
  words: ApiWord[];
}

interface ApiResource {
  name: string;
  author_name: string | null;
  language_name: string;
  iso_code: string;
}

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const response = await fetch(url);
  if (response.ok) return (await response.json()) as T;
  if (attempt < 4 && response.status >= 500) return fetchJson(url, attempt + 1);
  throw new Error(`${url}: HTTP ${response.status}`);
}

async function fetchVerses(surah: number, language: string) {
  const verses: ApiVerse[] = [];
  for (let page: number | null = 1; page; ) {
    const url = `${API}/verses/by_chapter/${surah}?words=true&per_page=50&page=${page}&word_translation_language=${language}&word_fields=text_uthmani`;
    const data: { verses: ApiVerse[]; pagination: { next_page: number | null } } = await fetchJson(url);
    verses.push(...data.verses);
    page = data.pagination.next_page;
  }
  return verses;
}

/** quran.com's resource list, one entry per language (the first listed wins). */
async function availableGlosses(): Promise<WordGlossInfo[]> {
  const data = await fetchJson<{ word_by_word_translations: ApiResource[] }>(`${API}/resources/word_by_word_translations`);
  const byLanguage = new Map<string, WordGlossInfo>();
  for (const resource of data.word_by_word_translations) {
    if (!/^[a-z]{2,3}$/.test(resource.iso_code) || byLanguage.has(resource.iso_code)) continue;
    byLanguage.set(resource.iso_code, {
      languageCode: resource.iso_code,
      languageName: resource.language_name,
      name: resource.name,
      author: resource.author_name && resource.author_name !== "Unknown" ? resource.author_name : null,
    });
  }
  return [...byLanguage.values()].sort((a, b) => a.languageCode.localeCompare(b.languageCode));
}

const clean = (text: string | null | undefined) => (text ?? "").trim();

/** Aligned values for one surah, or an error naming the ayah that failed. */
function alignSurah(surah: number, tokensByAyah: Map<number, string[]>, verses: ApiVerse[], pick: (word: ApiWord) => string): WordValuesFile {
  return {
    surah,
    ayat: verses.map((verse) => {
      const tokens = tokensByAyah.get(verse.verse_number);
      if (!tokens) throw new Error(`${surah}:${verse.verse_number} is not in our Arabic text`);
      const source: SourceWord[] = verse.words
        .filter((word) => word.char_type_name === "word") // "end" is the ayah number.
        .map((word) => ({ uthmani: clean(word.text_uthmani), value: pick(word) }));
      const words = alignWords(tokens, source);
      if (!words) throw new Error(`${surah}:${verse.verse_number}: words don't line up with our text`);
      // An empty string from the source is "no value", never a guess.
      return { ayah: verse.verse_number, words: words.map((value) => value || null) };
    }),
  };
}

async function writeJson(relativePath: string, data: unknown) {
  const file = path.join(OUT_DIR, relativePath);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data));
}

async function buildSurah(surah: number, languages: string[]) {
  const arabic = JSON.parse(await readFile(path.resolve(`public/quran/arabic/${surah}.json`), "utf8")) as {
    ayat: { ayah: number; text: string }[];
  };
  const tokensByAyah = new Map(arabic.ayat.map((ayah) => [ayah.ayah, ayah.text.split(/\s+/)]));

  for (const language of languages) {
    const verses = await fetchVerses(surah, language);
    if (verses.length !== arabic.ayat.length) throw new Error(`Surah ${surah} (${language}): ${verses.length} ayat, expected ${arabic.ayat.length}`);

    await writeJson(`gloss/${language}/${surah}.json`, alignSurah(surah, tokensByAyah, verses, (word) => clean(word.translation?.text)));
    if (language === TRANSLITERATION_FROM) {
      await writeJson(`transliteration/${surah}.json`, alignSurah(surah, tokensByAyah, verses, (word) => clean(word.transliteration?.text)));
    }
  }
}

async function main() {
  const glosses = await availableGlosses();
  const requested = process.argv.slice(2);
  const unknown = requested.filter((code) => !glosses.some((gloss) => gloss.languageCode === code));
  if (unknown.length) throw new Error(`quran.com has no word-by-word data for: ${unknown.join(", ")}`);

  const chosen = requested.length ? glosses.filter((gloss) => requested.includes(gloss.languageCode)) : glosses;
  const languages = chosen.map((gloss) => gloss.languageCode);

  const queue = Array.from({ length: SURAH_COUNT }, (_, index) => index + 1);
  const failures: string[] = [];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let surah = queue.shift(); surah; surah = queue.shift()) {
        try {
          await buildSurah(surah, languages);
          process.stdout.write(`${surah} `);
        } catch (error) {
          failures.push((error as Error).message);
        }
      }
    }),
  );
  console.log();
  if (failures.length) throw new Error(`Stopped, nothing to trust in a partial build:\n${failures.join("\n")}`);

  // Keep languages built earlier when only some are rebuilt.
  const manifestPath = path.join(OUT_DIR, "manifest.json");
  const previous = await readFile(manifestPath, "utf8").then((text) => JSON.parse(text) as WordDataManifest, () => null);
  const merged = new Map((previous?.glosses ?? []).map((gloss) => [gloss.languageCode, gloss]));
  for (const gloss of chosen) merged.set(gloss.languageCode, gloss);

  const manifest: WordDataManifest = {
    source: {
      name: "Quran.com",
      url: "https://quran.com",
      api: `${API}/verses/by_chapter`,
      retrievedAt: new Date().toISOString().slice(0, 10),
    },
    transliteration:
      languages.includes(TRANSLITERATION_FROM) || previous?.transliteration
        ? { languageCode: TRANSLITERATION_FROM, scheme: "Latin (quran.com)" }
        : null,
    glosses: [...merged.values()].sort((a, b) => a.languageCode.localeCompare(b.languageCode)),
  };
  await writeJson("manifest.json", manifest);
  console.log(`Word data: ${manifest.glosses.map((gloss) => gloss.languageCode).join(", ")}${manifest.transliteration ? " + transliteration" : ""}`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
