/**
 * Copies Noor's data into Supabase:
 *
 *   pnpm data:sync                 database tables + Storage files
 *   pnpm data:sync --db-only       only the tables (fast, a few seconds)
 *
 * Database: languages, surahs, surah_names, translations, ui_messages.
 * Storage:  every file in public/quran → bucket "quran" (about 8,900 JSON).
 *
 * Git and the generated files stay the source of truth; this script only
 * mirrors them. Every write is an upsert (insert or update), so running it
 * again is safe and simply refreshes the copy (idempotent).
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.
 * The secret key bypasses Row Level Security, so it must never reach the
 * browser: it is only read here, never with a NEXT_PUBLIC_ prefix.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { SUPPORTED_LANGUAGES } from "../src/config/languages.ts";
import { MOCK_SURAH_LIST } from "../src/data/mock/surah-list.ts";
import type { SurahNamesFile, TranslationManifest } from "../src/types/translation.ts";

const DATA_DIR = path.resolve("public/quran");
const MESSAGES_DIR = path.resolve("src/i18n/messages");
const BUCKET = "quran";
const UPLOAD_CONCURRENCY = 12;
const MAX_ATTEMPTS = 3;

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await readFile(filePath, "utf8")) as T;
}

async function upsert(supabase: SupabaseClient, table: string, rows: object[], onConflict: string) {
  if (rows.length === 0) return;
  const { error } = await supabase.from(table).upsert(rows, { onConflict });
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`✓ ${table}: ${rows.length} rows`);
}

async function syncDatabase(supabase: SupabaseClient) {
  await upsert(
    supabase,
    "languages",
    SUPPORTED_LANGUAGES.map((language, index) => ({
      code: language.code,
      name_english: language.nameEnglish,
      name_native: language.nameNative,
      flag: language.flag,
      direction: language.direction,
      sort_order: index,
    })),
    "code",
  );

  await upsert(
    supabase,
    "surahs",
    MOCK_SURAH_LIST.map((surah) => ({
      number: surah.number,
      slug: surah.slug,
      name_transliterated: surah.nameTransliterated,
      name_translated: surah.nameTranslated,
      name_arabic: surah.nameArabic,
      ayah_count: surah.ayahCount,
      juz: surah.juz,
      revelation_place: surah.revelationPlace,
    })),
    "number",
  );

  const namesDir = path.join(DATA_DIR, "surah-names");
  const nameRows = [];
  for (const file of (await readdir(namesDir)).filter((name) => name.endsWith(".json"))) {
    const names = await readJson<SurahNamesFile>(path.join(namesDir, file));
    const languageCode = path.basename(file, ".json");
    for (const [surahNumber, name] of Object.entries(names)) {
      nameRows.push({ language_code: languageCode, surah_number: Number(surahNumber), name });
    }
  }
  await upsert(supabase, "surah_names", nameRows, "language_code,surah_number");

  const manifest = await readJson<TranslationManifest>(path.join(DATA_DIR, "manifest.json"));
  await upsert(
    supabase,
    "translations",
    manifest.translations.map((translation) => ({
      id: translation.id,
      language_code: translation.languageCode,
      source_url: translation.sourceUrl,
      ayah_count: translation.ayahCount,
    })),
    "id",
  );

  const messageRows = [];
  for (const file of (await readdir(MESSAGES_DIR)).filter((name) => name.endsWith(".json"))) {
    messageRows.push({
      locale: path.basename(file, ".json"),
      messages: await readJson(path.join(MESSAGES_DIR, file)),
      updated_at: new Date().toISOString(),
    });
  }
  await upsert(supabase, "ui_messages", messageRows, "locale");
}

/** Every file under `dir`, as paths relative to it ("translations/x/1.json"). */
async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)));
}

async function uploadWithRetry(supabase: SupabaseClient, relativePath: string) {
  const body = await readFile(path.join(DATA_DIR, relativePath));

  for (let attempt = 1; ; attempt++) {
    const { error } = await supabase.storage.from(BUCKET).upload(relativePath, body, {
      contentType: "application/json",
      // One day in browsers and the CDN; a rerun of this script replaces files.
      cacheControl: "86400",
      upsert: true,
    });
    if (!error) return;
    if (attempt === MAX_ATTEMPTS) throw new Error(`${relativePath}: ${error.message}`);
    // Exponential backoff: wait 1s, then 2s, so a brief network hiccup or
    // rate limit does not fail the whole run.
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
  }
}

async function syncStorage(supabase: SupabaseClient) {
  const files = await listFiles(DATA_DIR);
  let done = 0;
  let next = 0;

  // A fixed pool of workers pulls from one shared queue: never more than
  // UPLOAD_CONCURRENCY uploads at once, whatever the number of files.
  const worker = async () => {
    while (next < files.length) {
      const file = files[next++];
      await uploadWithRetry(supabase, file);
      done++;
      if (done % 500 === 0 || done === files.length) console.log(`  storage: ${done}/${files.length}`);
    }
  };

  await Promise.all(Array.from({ length: UPLOAD_CONCURRENCY }, worker));
  console.log(`✓ storage bucket "${BUCKET}": ${files.length} files`);
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
    process.exit(1);
  }

  const supabase = createClient(url, secretKey, { auth: { persistSession: false } });

  await syncDatabase(supabase);
  if (!process.argv.includes("--db-only")) await syncStorage(supabase);

  console.log(`\nDone. Set NEXT_PUBLIC_QURAN_DATA_BASE_URL=${url}/storage/v1/object/public/${BUCKET}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
