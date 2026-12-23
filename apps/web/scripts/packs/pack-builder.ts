/** Builds the zips and the index. The command is ../build-packs.ts. */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { TafseerPackManifest, TranslationManifest, WordsManifest } from "../../src/lib/mobile/packs-catalog.ts";

import { listPackSources, SURAH_COUNT, type PacksIndex, type PackSource } from "./pack-sources.ts";
import { writeZip, type ZipEntry } from "./zip-writer.ts";

export const PACKS_INDEX = "packs/index.v1.json";

export interface BuildPacksOptions {
  /** Folders laid out like public/quran, searched in order. */
  roots: readonly string[];
  /** Receives `packs/…`. nginx serves it as /quran/packs/…. */
  out: string;
  /** Local use only: leave out packs whose files are not on this machine. */
  allowMissing?: boolean;
}

export interface BuildPacksResult {
  index: PacksIndex;
  skipped: string[];
}

function findFile(roots: readonly string[], relative: string) {
  return roots.map((root) => path.join(root, relative)).find((file) => existsSync(file));
}

async function readManifest<T>(roots: readonly string[], relative: string): Promise<T | null> {
  const file = findFile(roots, relative);
  return file ? (JSON.parse(await readFile(file, "utf8")) as T) : null;
}

/** All 114 files, or null when one is absent. Broken JSON always throws: it must never reach a phone. */
async function readEntries(roots: readonly string[], source: PackSource): Promise<ZipEntry[] | null> {
  const entries: ZipEntry[] = [];
  for (let surah = 1; surah <= SURAH_COUNT; surah++) {
    const relative = `${source.directory}/${surah}.json`;
    const file = findFile(roots, relative);
    if (!file) return null;
    const body = await readFile(file);
    try {
      JSON.parse(body.toString("utf8"));
    } catch {
      throw new Error(`${file} is not valid JSON`);
    }
    entries.push({ path: relative, body });
  }
  return entries;
}

/** Hash of the text itself, so a pack's version changes only when its text does. */
function contentVersion(entries: readonly ZipEntry[]) {
  const hash = createHash("sha256");
  for (const { path: name, body } of entries) hash.update(`${name}\0${body.length}\0`).update(body);
  return hash.digest("hex").slice(0, 8);
}

/** A reader or a second run never sees a half-written file. */
async function writeAtomically(file: string, body: Buffer | string) {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.part`;
  await writeFile(temporary, body);
  await rename(temporary, file);
}

export async function buildPacks({ roots, out, allowMissing = false }: BuildPacksOptions): Promise<BuildPacksResult> {
  const translations = await readManifest<TranslationManifest>(roots, "manifest.json");
  const words = await readManifest<WordsManifest>(roots, "words/manifest.json");
  const tafseer = await readManifest<TafseerPackManifest>(roots, "tafseer/manifest.json");
  if (!translations || !words) throw new Error(`manifest.json or words/manifest.json not found in ${roots.join(", ")}`);
  if (!tafseer && !allowMissing) throw new Error("tafseer/manifest.json not found (run deploy/download-quran-data.sh)");

  const index: PacksIndex = { version: 1, packs: [] };
  const skipped: string[] = [];

  for (const source of listPackSources(translations, words, tafseer)) {
    const entries = await readEntries(roots, source);
    if (!entries) {
      skipped.push(source.id);
      continue;
    }
    const version = contentVersion(entries);
    const relative = `packs/${source.kind}/${source.id.slice(source.id.indexOf(":") + 1)}.${version}.zip`;
    const target = path.join(out, relative);
    // A published zip is never rewritten: caches hold it for a year, and a
    // newer zlib could pack the same text into different bytes.
    const published = existsSync(target);
    const zip = published ? await readFile(target) : writeZip(entries);
    if (!published) await writeAtomically(target, zip);
    const sha256 = createHash("sha256").update(zip).digest("hex");

    index.packs.push({
      id: source.id,
      kind: source.kind,
      language: source.language,
      name: source.name,
      author: source.author,
      sourceUrl: source.sourceUrl,
      version,
      fileCount: entries.length,
      zipBytes: zip.length,
      unpackedBytes: entries.reduce((sum, entry) => sum + entry.body.length, 0),
      sha256,
      path: relative,
    });
  }

  if (skipped.length > 0 && !allowMissing) {
    throw new Error(`${skipped.length} packs have missing files: ${skipped.join(", ")}`);
  }
  // Last, so the index never names a zip that is not there yet.
  await writeAtomically(path.join(out, PACKS_INDEX), JSON.stringify(index));
  return { index, skipped };
}
