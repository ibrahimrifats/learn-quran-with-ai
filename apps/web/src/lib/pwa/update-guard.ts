/**
 * Things that must never be cut off by an app update reload: a playing
 * recitation, an open microphone, a half-typed message. Each holds the guard
 * while it runs; the updater asks `isUpdateBlocked()` before reloading.
 *
 * A module-level Set, not React state: the audio player and the mic dock
 * live in different trees from the updater, and nothing needs to re-render.
 */
const holds = new Set<string>();

/** Returns the release function. Safe to call twice. */
export function holdUpdates(reason: string) {
  holds.add(reason);
  return () => {
    holds.delete(reason);
  };
}

export function isUpdateBlocked() {
  if (holds.size > 0) return true;
  if (typeof document === "undefined") return false;

  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  return active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName);
}
