/**
 * Loads a tafseer from a SQLite file into Supabase (tafseer_sources and
 * tafseer_entries). The reader shows it with no code change.
 *
 *   pnpm data:tafseer <file.db> --id bn_abu_bakr_zakaria --lang bn \
 *     --name "Tafsir Abu Bakr Zakaria" [--description "…"] [--url https://…] [--priority 100]
 *
 * Expected table (the common quran.com-style export):
 *   tafsir(ayah_key "2:6", group_ayah_key, from_ayah, to_ayah, ayah_keys, text HTML)
 * A commentary covering several ayat is stored once on the first ayah of the
 * group; the other ayat of the group have empty text and are skipped.
 *
 * Every write is an upsert on the primary key, so a rerun refreshes the
 * copy instead of duplicating it (idempotent). Needs SUPABASE_SECRET_KEY.
 */
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";

import { createClient } from "@supabase/supabase-js";

import { htmlToParagraphs } from "./tafseer/html-to-paragraphs.ts";

const BATCH_SIZE = 200;

interface SqliteRow {
  ayah_key: string;
  group_ayah_key: string;
  from_ayah: string;
  to_ayah: string;
  text: string | null;
}

interface EntryRow {
  source_id: string;
  surah: number;
  ayah_from: number;
  ayah_to: number;
  paragraphs: string[];
}

/** "2:255" → [2, 255]; throws on anything else, so bad data never reaches the DB. */
function parseAyahKey(key: string): [number, number] {
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(key.trim());
  if (!match) throw new Error(`Invalid ayah key: "${key}"`);
  return [Number(match[1]), Number(match[2])];
}

function readEntries(dbPath: string, sourceId: string): EntryRow[] {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = db
    .prepare("select ayah_key, group_ayah_key, from_ayah, to_ayah, text from tafsir")
    .all() as unknown as SqliteRow[];
  db.close();

  const entries: EntryRow[] = [];
  for (const row of rows) {
    if (row.ayah_key !== row.group_ayah_key) continue;
    const paragraphs = htmlToParagraphs(row.text ?? "");
    if (paragraphs.length === 0) continue;

    const [surah, ayahFrom] = parseAyahKey(row.from_ayah || row.ayah_key);
    const [toSurah, ayahTo] = parseAyahKey(row.to_ayah || row.ayah_key);
    if (toSurah !== surah || ayahTo < ayahFrom || surah < 1 || surah > 114) {
      throw new Error(`Invalid range on ${row.ayah_key}: ${row.from_ayah}..${row.to_ayah}`);
    }
    entries.push({ source_id: sourceId, surah, ayah_from: ayahFrom, ayah_to: ayahTo, paragraphs });
  }
  return entries;
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      id: { type: "string" },
      lang: { type: "string" },
      name: { type: "string" },
      url: { type: "string" },
      description: { type: "string" },
      priority: { type: "string", default: "100" },
      "dry-run": { type: "boolean", default: false },
    },
  });

  const [dbPath] = positionals;
  if (!dbPath || !values.id || !values.lang || !values.name) {
    console.error('Usage: pnpm data:tafseer <file.db> --id <id> --lang <code> --name "<name>" [--description] [--url] [--priority] [--dry-run]');
    process.exit(1);
  }

  const entries = readEntries(dbPath, values.id);
  const covered = entries.reduce((sum, entry) => sum + entry.ayah_to - entry.ayah_from + 1, 0);
  console.log(`Read ${entries.length} entries covering ${covered} ayat.`);
  if (values["dry-run"]) {
    console.log(JSON.stringify(entries[0], null, 2).slice(0, 800));
    return;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
    process.exit(1);
  }
  const supabase = createClient(url, secretKey, { auth: { persistSession: false } });

  const { error: sourceError } = await supabase.from("tafseer_sources").upsert(
    {
      id: values.id,
      name: values.name,
      language_code: values.lang,
      source_url: values.url ?? null,
      description: values.description ?? null,
      priority: Number(values.priority),
    },
    { onConflict: "id" },
  );
  if (sourceError) throw new Error(`tafseer_sources: ${sourceError.message}`);

  // Batches keep each request well under the API's body size limit.
  for (let start = 0; start < entries.length; start += BATCH_SIZE) {
    const batch = entries.slice(start, start + BATCH_SIZE);
    const { error } = await supabase
      .from("tafseer_entries")
      .upsert(batch, { onConflict: "source_id,surah,ayah_from" });
    if (error) throw new Error(`tafseer_entries (rows ${start}+): ${error.message}`);
    console.log(`  ${Math.min(start + BATCH_SIZE, entries.length)}/${entries.length}`);
  }

  console.log(`✓ ${values.id}: ${entries.length} entries in "${values.lang}"`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
