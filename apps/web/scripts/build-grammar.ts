/**
 * Builds word morphology (root, lemma, stem) from the Quranic Universal
 * Library (QUL, qul.tarteel.ai) files the maintainer downloaded:
 *
 *   pnpm data:grammar
 *
 * Input:  ../../data/raw/qul/word-{root,lemma,stem}.db.zip, kept unchanged (SHA-256 in the manifest)
 * Output: public/quran/words/grammar/{surah}.json + manifest.json
 *
 * QUL addresses words as surah:ayah:word in quran.com's numbering. Those are
 * lined up with the words of our Uthmani text the same way the word meanings
 * are (words/align-words.ts), and the build stops if an ayah can't be lined
 * up. Values are copied as published; a missing value stays missing.
 * Licence on QUL: "Not yet confirmed"; publishing approved by the maintainer (2026-12-08).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { WordGrammarFile, WordGrammarManifest, WordMorphology } from "../src/types/word.ts";
import { alignWords } from "./words/align-words.ts";

const RAW_DIR = path.resolve("../../data/raw/qul");
const OUT_DIR = path.resolve("public/quran/words/grammar");
const API = "https://api.qurancdn.com/api/qdc/verses/by_chapter";
const SURAH_COUNT = 114;
const CONCURRENCY = 4;

const SOURCES = [
  { zip: "word-root.db.zip", db: "word-root.db", field: "root", sql: "SELECT w.word_location AS location, r.arabic_trilateral AS value FROM root_words w JOIN roots r ON r.id = w.root_id" },
  { zip: "word-lemma.db.zip", db: "word-lemma.db", field: "lemma", sql: "SELECT w.word_location AS location, l.text AS value FROM lemma_words w JOIN lemmas l ON l.id = w.lemma_id" },
  { zip: "word-stem.db.zip", db: "word-stem.db", field: "stem", sql: "SELECT w.word_location AS location, s.text AS value FROM stem_words w JOIN stems s ON s.id = w.stem_id" },
] as const;

interface ApiWord {
  char_type_name: string;
  position: number;
  text_uthmani?: string;
}

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const response = await fetch(url);
  if (response.ok) return (await response.json()) as T;
  if (attempt < 4 && response.status >= 500) return fetchJson(url, attempt + 1);
  throw new Error(`${url}: HTTP ${response.status}`);
}

async function surahWords(surah: number) {
  const verses: { verse_number: number; words: ApiWord[] }[] = [];
  for (let page: number | null = 1; page; ) {
    const data: { verses: typeof verses; pagination: { next_page: number | null } } = await fetchJson(
      `${API}/${surah}?words=true&per_page=50&page=${page}&word_fields=text_uthmani`,
    );
    verses.push(...data.verses);
    page = data.pagination.next_page;
  }
  return verses;
}

/** "ث   و   ي" → "ث و ي": spacing only, the letters are untouched. */
const tidy = (value: string) => value.trim().replace(/\s+/g, " ");

async function readMorphology() {
  const work = await mkdtemp(path.join(tmpdir(), "noor-qul-"));
  const byLocation = new Map<string, WordMorphology>();
  const files: { name: string; sha256: string }[] = [];
  try {
    for (const source of SOURCES) {
      const zip = path.join(RAW_DIR, source.zip);
      files.push({ name: source.zip, sha256: createHash("sha256").update(await readFile(zip)).digest("hex") });
      execFileSync("unzip", ["-o", "-q", zip, source.db, "-d", work]);
      const db = new DatabaseSync(path.join(work, source.db), { readOnly: true });
      for (const row of db.prepare(source.sql).all() as { location: string; value: string | null }[]) {
        if (!row.value || !/^\d+:\d+:\d+$/.test(row.location)) continue;
        const entry = byLocation.get(row.location) ?? {};
        entry[source.field] = tidy(row.value);
        byLocation.set(row.location, entry);
      }
      db.close();
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  return { byLocation, files };
}

async function buildSurah(surah: number, byLocation: Map<string, WordMorphology>) {
  const arabic = JSON.parse(await readFile(path.resolve(`public/quran/arabic/${surah}.json`), "utf8")) as { ayat: { ayah: number; text: string }[] };
  const tokensByAyah = new Map(arabic.ayat.map((ayah) => [ayah.ayah, ayah.text.split(/\s+/)]));
  const verses = await surahWords(surah);

  const file: WordGrammarFile = {
    surah,
    ayat: verses.map((verse) => {
      const tokens = tokensByAyah.get(verse.verse_number);
      if (!tokens) throw new Error(`${surah}:${verse.verse_number} is not in our Arabic text`);
      const words = verse.words.filter((word) => word.char_type_name === "word");
      const aligned = alignWords(tokens, words.map((word) => ({ uthmani: word.text_uthmani ?? "", value: String(word.position) })));
      if (!aligned) throw new Error(`${surah}:${verse.verse_number}: words don't line up with our text`);
      return {
        ayah: verse.verse_number,
        words: aligned.map((positions) =>
          positions === null ? null : positions.split(" ").map((position) => byLocation.get(`${surah}:${verse.verse_number}:${position}`) ?? {}),
        ),
      };
    }),
  };
  await writeFile(path.join(OUT_DIR, `${surah}.json`), JSON.stringify(file));
}

async function main() {
  const { byLocation, files } = await readMorphology();
  console.log(`QUL entries: ${byLocation.size} words`);
  await mkdir(OUT_DIR, { recursive: true });

  const queue = Array.from({ length: SURAH_COUNT }, (_, index) => index + 1);
  const failures: string[] = [];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let surah = queue.shift(); surah; surah = queue.shift()) {
        await buildSurah(surah, byLocation).catch((error: Error) => failures.push(error.message));
      }
    }),
  );
  if (failures.length) throw new Error(`Stopped, nothing to trust in a partial build:\n${failures.join("\n")}`);

  const manifest: WordGrammarManifest = {
    source: {
      name: "Quranic Universal Library (QUL) · Tarteel",
      url: "https://qul.tarteel.ai/resources/morphology",
      licence: "Not yet confirmed (as shown on QUL)",
      approvedBy: "maintainer, 2026-12-08",
      files,
      builtAt: new Date().toISOString().slice(0, 10),
    },
  };
  await writeFile(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 1));
  console.log(`Grammar: ${SURAH_COUNT} surahs`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
