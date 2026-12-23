/** Which packs exist and which files go in each, from the served manifests. */
import type { TafseerPackManifest, TranslationManifest, WordsManifest } from "../../src/lib/mobile/packs-catalog.ts";

export type ZipPackKind = "translation" | "gloss" | "tafseer";

export interface PackSource {
  /** Same ids as `GET /api/mobile/v1/packs`, so installed packs keep their identity. */
  id: string;
  kind: ZipPackKind;
  language: string;
  name: string;
  author: string | null;
  /** The credit link the app shows (INVARIANTS #1). Null when the manifest has none. */
  sourceUrl: string | null;
  /** Folder of 1.json … 114.json, and the path the files keep inside the zip. */
  directory: string;
}

/** The index is public and permanent; changing its shape means a v2 file. */
export interface PacksIndex {
  version: 1;
  packs: Array<
    Omit<PackSource, "directory"> & {
      /** Hash of the unpacked files. Changes only when the text changes. */
      version: string;
      fileCount: number;
      zipBytes: number;
      unpackedBytes: number;
      /** Of the zip file, to check a download before unpacking it. */
      sha256: string;
      /** Relative to the data base URL: `{base}/{path}`. */
      path: string;
    }
  >;
}

export const SURAH_COUNT = 114;
const SAFE_ID = /^[a-z0-9_-]+$/i;

export function listPackSources(
  translations: TranslationManifest,
  words: WordsManifest,
  tafseer: TafseerPackManifest | null,
): PackSource[] {
  const sources: PackSource[] = [
    ...translations.translations.map((item) => ({
      id: `translation:${item.id}`,
      kind: "translation" as const,
      language: item.languageCode,
      name: item.id,
      author: null,
      sourceUrl: item.sourceUrl,
      directory: `translations/${item.id}`,
    })),
    ...words.glosses.map((item) => ({
      id: `gloss:${item.languageCode}`,
      kind: "gloss" as const,
      language: item.languageCode,
      name: item.name,
      author: item.author,
      sourceUrl: null,
      directory: `words/gloss/${item.languageCode}`,
    })),
    ...(tafseer?.sources ?? []).map((item) => ({
      id: `tafseer:${item.id}`,
      kind: "tafseer" as const,
      language: item.languageCode,
      name: item.name,
      author: item.author,
      sourceUrl: null,
      directory: `tafseer/${item.id}`,
    })),
  ];
  for (const { id } of sources) {
    // Ids become file names and URLs.
    if (!SAFE_ID.test(id.slice(id.indexOf(":") + 1))) throw new Error(`Unsafe pack id: ${id}`);
  }
  return sources;
}
