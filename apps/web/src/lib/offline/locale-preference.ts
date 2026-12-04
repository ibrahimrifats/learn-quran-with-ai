import { LOCALE_PREF_PATH, PREFS_CACHE } from "./cache-names";

/**
 * Tells the service worker which language the reader chose, so the
 * installed app opens in it even offline (public/sw.js, localeRedirect).
 *
 * The cookie alone is not enough: a worker cannot read document cookies in
 * every browser, but every browser lets it read Cache Storage. Await this
 * before navigating, or the worker may still redirect to the old language.
 */
export async function rememberLocaleForWorker(locale: string) {
  try {
    if (typeof caches === "undefined") return;
    const cache = await caches.open(PREFS_CACHE);
    await cache.put(LOCALE_PREF_PATH, new Response(locale, { headers: { "Content-Type": "text/plain" } }));
  } catch {
    // Storage blocked (private mode): online, proxy.ts still applies the cookie.
  }
}
