import type { MushafReader } from "@/data/ports/mushaf-ports";
import { isMushafId, MUSHAF_PAGE_COUNT } from "@/lib/mushaf/mushaf-config";
import type { MushafId, MushafIndex, MushafPage } from "@/types/mushaf";

/** Reads one JSON file under the Quran data root ("mushaf/madani/pages/2.json"); null when missing. */
export type JsonLoader = (relativePath: string) => Promise<unknown>;

/**
 * Reads public/quran/mushaf/{mushaf}/ (built by `pnpm data:mushaf`). The
 * loader decides where from: the disk or CDN on the server (cached with
 * "use cache"), fetch in the browser. So one class serves both, and tests
 * pass a fake loader.
 *
 * The mushaf id and page are checked against fixed allowlists before they
 * touch a path, so a URL like "../../x" can never leave the data folder.
 * Results are kept per page (each holds ~3–5 KB); failed loads are
 * forgotten so the next call can try again.
 */
export class StaticMushafReader implements MushafReader {
  private readonly cache = new Map<string, Promise<unknown>>();

  constructor(private readonly load: JsonLoader) {}

  getIndex(mushaf: MushafId): Promise<MushafIndex | null> {
    if (!isMushafId(mushaf)) return Promise.resolve(null);
    return this.cached<MushafIndex>(`mushaf/${mushaf}/index.json`);
  }

  getPage(mushaf: MushafId, page: number): Promise<MushafPage | null> {
    if (!isMushafId(mushaf) || !Number.isInteger(page) || page < 1 || page > MUSHAF_PAGE_COUNT[mushaf]) {
      return Promise.resolve(null);
    }
    return this.cached<MushafPage>(`mushaf/${mushaf}/pages/${page}.json`);
  }

  private cached<T>(relativePath: string): Promise<T | null> {
    const hit = this.cache.get(relativePath);
    if (hit) return hit as Promise<T | null>;

    const loading = this.load(relativePath)
      .catch(() => null)
      .then((value) => {
        if (!value) this.cache.delete(relativePath);
        return (value ?? null) as T | null;
      });
    this.cache.set(relativePath, loading);
    return loading;
  }
}

/** Browser loader: same-origin /quran or the Quran data CDN. */
export function fetchJsonLoader(baseUrl: string, fetcher: typeof fetch = (url) => fetch(url)): JsonLoader {
  return async (relativePath) => {
    const response = await fetcher(`${baseUrl}/${relativePath}`);
    return response.ok ? response.json() : null;
  };
}
