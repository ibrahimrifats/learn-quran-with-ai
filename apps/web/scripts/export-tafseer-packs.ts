/**
 * Exports `public.tafseer_entries` into static per-surah JSON packs and a
 * manifest in Supabase Storage bucket `quran` (and optionally local
 * `public/quran/tafseer/`):
 *
 *   pnpm data:tafseer-packs
 *   pnpm data:tafseer-packs --local-only
 *   pnpm data:tafseer-packs --local-only --out DIR   (deploy/build-quran-packs.sh)
 *
 * Layout:
 *   tafseer/{source}/{surah}.json   (surah 1..114)
 *   tafseer/manifest.json           (list of sources with exact byte sizes)
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "quran";
const outFlag = process.argv.indexOf("--out");
const LOCAL_ROOT = path.resolve(outFlag > 0 ? process.argv[outFlag + 1] : "public/quran/tafseer");
const UPLOAD_CONCURRENCY = 10;
const MAX_ATTEMPTS = 3;

interface TafseerSourceRow {
  id: string;
  name: string;
  language_code: string;
  source_url: string | null;
  priority: number;
}

interface TafseerEntryRow {
  surah: number;
  ayah_from: number;
  ayah_to: number;
  paragraphs: string[];
}

interface TafseerManifestSource {
  id: string;
  languageCode: string;
  name: string;
  author: string | null;
  bytes: number;
  fileCount: number;
  version: string;
}

async function uploadWithRetry(
  supabase: SupabaseClient,
  storagePath: string,
  body: Buffer,
  cacheControl: string,
) {
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { error } = await supabase.storage.from(BUCKET).upload(storagePath, body, {
      contentType: "application/json",
      cacheControl,
      upsert: true,
    });
    if (!error) return;
    lastError = new Error(`${storagePath}: ${error.message}`);
    await new Promise((r) => setTimeout(r, attempt * 400));
  }
  throw lastError ?? new Error(`Failed uploading ${storagePath}`);
}

async function runPool<T>(items: readonly T[], concurrency: number, worker: (item: T) => Promise<void>) {
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
}

async function main() {
  const localOnly = process.argv.includes("--local-only");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
  }

  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: sources, error: srcError } = await supabase
    .from("tafseer_sources")
    .select("id, name, language_code, source_url, priority")
    .order("language_code", { ascending: true })
    .order("priority", { ascending: true })
    .order("id", { ascending: true });

  if (srcError) throw new Error(`tafseer_sources: ${srcError.message}`);
  const sourceList = (sources ?? []) as TafseerSourceRow[];
  const version = new Date().toISOString().slice(0, 10);
  const manifestSources: TafseerManifestSource[] = [];

  await mkdir(LOCAL_ROOT, { recursive: true });

  for (const source of sourceList) {
    const sourceDir = path.join(LOCAL_ROOT, source.id);
    await mkdir(sourceDir, { recursive: true });

    let totalBytes = 0;
    let fileCount = 0;
    const uploads: Array<{ storagePath: string; body: Buffer }> = [];

    for (let surah = 1; surah <= 114; surah++) {
      const { data: entries, error: entriesError } = await supabase
        .from("tafseer_entries")
        .select("surah, ayah_from, ayah_to, paragraphs")
        .eq("source_id", source.id)
        .eq("surah", surah)
        .order("ayah_from", { ascending: true });

      if (entriesError) {
        throw new Error(`tafseer_entries (${source.id}, surah ${surah}): ${entriesError.message}`);
      }

      const payload = {
        sourceId: source.id,
        surah,
        entries: ((entries ?? []) as TafseerEntryRow[]).map((row) => ({
          ayahFrom: row.ayah_from,
          ayahTo: row.ayah_to,
          paragraphs: row.paragraphs,
        })),
      };

      const body = Buffer.from(JSON.stringify(payload), "utf8");
      totalBytes += body.byteLength;
      fileCount += 1;

      await writeFile(path.join(sourceDir, `${surah}.json`), body);
      uploads.push({ storagePath: `tafseer/${source.id}/${surah}.json`, body });
    }

    if (!localOnly) {
      await runPool(uploads, UPLOAD_CONCURRENCY, async ({ storagePath, body }) => {
        await uploadWithRetry(supabase, storagePath, body, "86400");
      });
    }

    manifestSources.push({
      id: source.id,
      languageCode: source.language_code,
      name: source.name,
      author: null,
      bytes: totalBytes,
      fileCount,
      version,
    });
    console.log(`✓ tafseer/${source.id}: ${fileCount} files (${totalBytes} bytes)`);
  }

  const manifestBody = Buffer.from(
    JSON.stringify({
      version,
      generatedAt: new Date().toISOString(),
      sources: manifestSources,
    }),
    "utf8",
  );
  await writeFile(path.join(LOCAL_ROOT, "manifest.json"), manifestBody);

  if (!localOnly) {
    await uploadWithRetry(supabase, "tafseer/manifest.json", manifestBody, "3600");
  }
  console.log(`✓ tafseer/manifest.json (${manifestSources.length} sources)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
