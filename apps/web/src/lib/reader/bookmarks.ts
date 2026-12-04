import { createLocalJsonStore } from "@/lib/storage/local-json-store";

/** One saved ayah. Kept on this device only (localStorage), never uploaded. */
export interface Bookmark {
  surah: number;
  ayah: number;
  /** Epoch ms, newest first in the list. */
  savedAt: number;
}

export interface BookmarkData {
  v: 1;
  items: Bookmark[];
}

/** Plenty for a reader, and keeps the stored JSON small (≈ 20 KB at most). */
export const MAX_BOOKMARKS = 500;

const EMPTY: BookmarkData = { v: 1, items: [] };

const isPositiveInt = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;

/** Accepts only version 1 data with well-formed items; drops the rest. */
export function parseBookmarks(raw: unknown): BookmarkData | null {
  if (typeof raw !== "object" || raw === null) return null;
  const data = raw as { v?: unknown; items?: unknown };
  if (data.v !== 1 || !Array.isArray(data.items)) return null;

  const items = data.items.filter(
    (item): item is Bookmark =>
      typeof item === "object" &&
      item !== null &&
      isPositiveInt((item as Bookmark).surah) &&
      isPositiveInt((item as Bookmark).ayah) &&
      typeof (item as Bookmark).savedAt === "number",
  );

  return { v: 1, items: items.slice(0, MAX_BOOKMARKS) };
}

export const bookmarkKey = (surah: number, ayah: number) => `${surah}:${ayah}`;

export function isBookmarked(data: BookmarkData, surah: number, ayah: number) {
  return data.items.some((item) => item.surah === surah && item.ayah === ayah);
}

/** Adds the ayah at the top, or removes it if it was saved. Pure: returns new data. */
export function toggleBookmark(data: BookmarkData, surah: number, ayah: number, now: number): BookmarkData {
  if (isBookmarked(data, surah, ayah)) {
    return { v: 1, items: data.items.filter((item) => !(item.surah === surah && item.ayah === ayah)) };
  }
  return { v: 1, items: [{ surah, ayah, savedAt: now }, ...data.items].slice(0, MAX_BOOKMARKS) };
}

export const bookmarkStore = createLocalJsonStore<BookmarkData>("noor-bookmarks", EMPTY, parseBookmarks);
