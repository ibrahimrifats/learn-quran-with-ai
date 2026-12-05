/**
 * Cache Storage names shared by the page and the service worker.
 * public/sw.js is plain JS and cannot import this file: keep the two in sync.
 *
 * Two lifetimes, on purpose:
 *  - Page caches carry the build id (src/config/build.ts). Their HTML points
 *    at build-specific JS chunks, so every deploy must replace them.
 *  - The data cache does not. Translations, tafseer and recitation audio do
 *    not depend on the code, so an app update never makes a reader download
 *    hundreds of MB again. Bump the suffix only if the stored format changes.
 */
export const DATA_CACHE = "noor-data-v1";

/** Small settings the worker must read itself (it cannot see cookies). */
export const PREFS_CACHE = "noor-prefs-v1";
export const LOCALE_PREF_PATH = "/__noor/locale";

export function pageCacheName(buildId: string) {
  return `noor-${buildId}-pages`;
}
