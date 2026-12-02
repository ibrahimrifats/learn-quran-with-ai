import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Where the generated Quran JSON lives. The loader only knows this
 * interface, so moving the files from `public/` to a CDN (R2, S3) is one
 * env var, not a code change. This is the Strategy pattern.
 */
export interface QuranDataSource {
  /** Returns null when the file does not exist; throws on real failures. */
  readJson<T>(relativePath: string): Promise<T | null>;
}

function createFileSource(rootDir: string): QuranDataSource {
  return {
    async readJson<T>(relativePath: string) {
      try {
        const text = await readFile(path.join(rootDir, relativePath), "utf8");
        return JSON.parse(text) as T;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
  };
}

function createHttpSource(baseUrl: string): QuranDataSource {
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

  return {
    async readJson<T>(relativePath: string) {
      const response = await fetch(new URL(relativePath, base));
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Quran data ${relativePath}: HTTP ${response.status}`);
      return (await response.json()) as T;
    },
  };
}

/**
 * NEXT_PUBLIC_QURAN_DATA_BASE_URL set   → fetch over HTTP (CDN). The browser
 *   uses the same address for files it loads itself (src/config/quran-data.ts).
 * NEXT_PUBLIC_QURAN_DATA_BASE_URL unset → read `public/quran` from disk (local dev,
 * build-time prerendering, self-hosted `next start`).
 */
const publicBaseUrl = process.env.NEXT_PUBLIC_QURAN_DATA_BASE_URL;

export const quranDataSource: QuranDataSource = publicBaseUrl
  ? createHttpSource(publicBaseUrl)
  : createFileSource(path.join(process.cwd(), "public", "quran"));
