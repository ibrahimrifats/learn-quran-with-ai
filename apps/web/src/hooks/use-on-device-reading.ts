"use client";

import { useCallback, useSyncExternalStore } from "react";

import { bookmarkStore, isBookmarked, toggleBookmark } from "@/lib/reader/bookmarks";
import { lastReadStore } from "@/lib/reader/last-read";

/**
 * Bookmarks and last-read position, kept in localStorage on this device.
 * The server snapshot is always "empty", so server HTML stays identical for
 * every visitor (INVARIANT 6) and the real values appear after hydration.
 */
export function useBookmarks() {
  const data = useSyncExternalStore(bookmarkStore.subscribe, bookmarkStore.read, () => bookmarkStore.empty);

  const toggle = useCallback((surah: number, ayah: number) => toggleSavedAyah(surah, ayah), []);

  const isSaved = useCallback((surah: number, ayah: number) => isBookmarked(data, surah, ayah), [data]);

  return { items: data.items, isSaved, toggle };
}

export function toggleSavedAyah(surah: number, ayah: number) {
  bookmarkStore.write(toggleBookmark(bookmarkStore.read(), surah, ayah, Date.now()));
}

/**
 * Whether one ayah is saved. The snapshot is a boolean, so toggling one
 * bookmark re-renders that ayah only, not all 286 of Al-Baqarah.
 */
export function useIsAyahSaved(surah: number, ayah: number) {
  return useSyncExternalStore(
    bookmarkStore.subscribe,
    () => isBookmarked(bookmarkStore.read(), surah, ayah),
    () => false,
  );
}

export function useLastRead() {
  return useSyncExternalStore(lastReadStore.subscribe, lastReadStore.read, () => null);
}

export function saveLastRead(surah: number, ayah: number) {
  const current = lastReadStore.read();
  if (current?.surah === surah && current.ayah === ayah) return;
  lastReadStore.write({ v: 1, surah, ayah, at: Date.now() });
}
