import type { MushafId, MushafIndex, MushafPage } from "@/types/mushaf";

/**
 * A printed mushaf, page by page (Madani 15-line, IndoPak 15-line). Static
 * files built by `pnpm data:mushaf`, so it works the same on the server
 * (rendering a page) and in the browser (preloading neighbours, offline).
 */
export interface MushafReader {
  /** Page counts and page ↔ ayah lookups. Null when the data is missing. */
  getIndex(mushaf: MushafId): Promise<MushafIndex | null>;
  /** Null for an unknown mushaf, a page out of range or a missing file. Never throws. */
  getPage(mushaf: MushafId, page: number): Promise<MushafPage | null>;
}
