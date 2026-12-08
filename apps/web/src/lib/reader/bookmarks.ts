import { createLocalJsonStore } from "@/lib/storage/local-json-store";

/** One saved ayah. Kept on this device only (localStorage), never uploaded. */
export interface Bookmark {
  surah: number;
  ayah: number;
  /** Epoch ms, newest first in the list. */
  savedAt: number;
  /** A named set, e.g. "ramadan-1448" for Ramadan Saved Verses; none for plain bookmarks. */
  collection?: string;
  /** The reader's own note, plain text. */
  note?: string;
  tags?: string[];
}

const MAX_NOTE = 2000;
const MAX_TAGS = 12;

/** Keeps only well-formed optional fields, so a hand-edited value can't break the list. */
function cleanExtras(item: Bookmark): Bookmark {
  const clean: Bookmark = { surah: item.surah, ayah: item.ayah, savedAt: item.savedAt };
  if (typeof item.collection === "string" && item.collection.length <= 40) clean.collection = item.collection;
  if (typeof item.note === "string" && item.note) clean.note = item.note.slice(0, MAX_NOTE);
  if (Array.isArray(item.tags)) {
    const tags = item.tags.filter((tag): tag is string => typeof tag === "string" && tag.length > 0 && tag.length <= 30);
    if (tags.length) clean.tags = [...new Set(tags)].slice(0, MAX_TAGS);
  }
  return clean;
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

  return { v: 1, items: items.slice(0, MAX_BOOKMARKS).map(cleanExtras) };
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

/**
 * Saves the ayah with a collection, note and tags, or updates them if it is
 * already saved (Ramadan Saved Verses). Pure: returns new data.
 */
export function saveBookmarkDetails(
  data: BookmarkData,
  surah: number,
  ayah: number,
  details: Pick<Bookmark, "collection" | "note" | "tags">,
  now: number,
): BookmarkData {
  const existing = data.items.find((item) => item.surah === surah && item.ayah === ayah);
  const updated = cleanExtras({ ...(existing ?? { surah, ayah, savedAt: now }), ...details });
  const others = data.items.filter((item) => item !== existing);
  return { v: 1, items: [updated, ...others].slice(0, MAX_BOOKMARKS) };
}

/** Removes one saved ayah (pure). */
export const removeBookmark = (data: BookmarkData, surah: number, ayah: number): BookmarkData => ({
  v: 1,
  items: data.items.filter((item) => !(item.surah === surah && item.ayah === ayah)),
});

export const bookmarkStore = createLocalJsonStore<BookmarkData>("noor-bookmarks", EMPTY, parseBookmarks);
