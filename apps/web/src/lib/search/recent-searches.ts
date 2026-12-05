import { createLocalJsonStore } from "@/lib/storage/local-json-store";

/** At most this many recent searches are kept, newest first. */
export const MAX_RECENT_SEARCHES = 8;
const MAX_LENGTH = 60;

export function parseRecentSearches(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0 && item.length <= MAX_LENGTH)
    .slice(0, MAX_RECENT_SEARCHES);
}

/** Adds a search to the front; the same search typed differently ("al-kahf", "Al-Kahf") is kept once. */
export function addRecentSearch(list: readonly string[], search: string): string[] {
  const value = search.trim().slice(0, MAX_LENGTH);
  if (!value) return [...list];
  const key = value.toLocaleLowerCase();
  return [value, ...list.filter((item) => item.toLocaleLowerCase() !== key)].slice(0, MAX_RECENT_SEARCHES);
}

/** On this device only: never sent anywhere (INVARIANT 4). */
export const recentSearchStore = createLocalJsonStore<string[]>("noor-recent-searches", [], parseRecentSearches);
