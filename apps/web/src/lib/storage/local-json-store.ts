/**
 * A tiny typed store over one localStorage key, for on-device data such as
 * bookmarks and reading history. Nothing here is sent to a server.
 *
 * - `parse` validates what was read; bad or old data falls back to `empty`,
 *   so a corrupt value can never break a page.
 * - `subscribe` fits React's useSyncExternalStore and also hears changes made
 *   in other tabs (the `storage` event).
 * - Snapshots are cached per raw string, so React sees a stable object until
 *   the stored value really changes.
 */
export interface LocalJsonStore<T> {
  read: () => T;
  write: (value: T) => void;
  subscribe: (onChange: () => void) => () => void;
  empty: T;
}

export function createLocalJsonStore<T>(key: string, empty: T, parse: (raw: unknown) => T | null): LocalJsonStore<T> {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue = empty;

  const read = () => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      // Private mode or storage disabled: behave as if empty.
    }

    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;

    try {
      cachedValue = raw === null ? empty : (parse(JSON.parse(raw)) ?? empty);
    } catch {
      cachedValue = empty;
    }
    return cachedValue;
  };

  const write = (value: T) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Quota or private mode: the change lasts for this page only.
      cachedRaw = undefined;
      cachedValue = value;
    }
    listeners.forEach((listener) => listener());
  };

  const subscribe = (onChange: () => void) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) onChange();
    };

    listeners.add(onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { read, write, subscribe, empty };
}
