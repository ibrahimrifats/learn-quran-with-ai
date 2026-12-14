/**
 * The build id arrives in the worker's own URL (/sw.js?v=<build id>, set by
 * service-worker-register.tsx from NEXT_PUBLIC_BUILD_ID, new on every
 * deploy). A new build is a new URL, so the browser installs a new worker,
 * and `activate` below deletes the page and asset caches of older builds.
 *
 * Two things survive an update on purpose:
 *  - The recitation model. The TajweedFormer SDK keeps it in Quran Lab's
 *    frame, on Quran Lab's origin, which this worker cannot touch.
 *  - DATA_CACHE: what the reader downloaded (translations, tafseer, audio).
 *    It does not depend on the code, so an update never re-downloads it.
 *  - PREFS_CACHE: the reader's chosen language, so the app opens in it.
 *
 * Cache names must match src/lib/offline/cache-names.ts.
 */
const APP_VERSION = new URL(self.location.href).searchParams.get("v") ?? "dev";
const CACHE_VERSION = `noor-${APP_VERSION}`;
const DEFAULT_LOCALE_HOME = "/";
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const DATA_CACHE = "noor-data-v1";
// The reader's chosen language, written by the page (locale-preference.ts).
const PREFS_CACHE = "noor-prefs-v1";
const LOCALE_PREF_PATH = "/__noor/locale";

const DEFAULT_LOCALE = "en";
// Must equal SUPPORTED_LOCALE_CODES (src/config/languages.ts); a unit test
// checks it. Needed because "juz" and "bn" look alike: both are short words.
const LOCALES = new Set([
  "aa", "am", "ar", "as", "az", "bm", "bn", "bs", "ceb", "ckb", "de", "en", "es", "fa", "ff", "fr", "ha", "hi", "hr",
  "id", "ja", "km", "kn", "ky", "ln", "lt", "mdh", "mk", "ml", "mos", "nl", "om", "pa", "ps", "pt", "rn", "rw", "si",
  "so", "sq", "sr", "sv", "sw", "ta", "te", "tg", "th", "tl", "tr", "tw", "ug", "ur", "uz", "vi", "yo", "zh",
]);

const PRECACHE_URLS = [
  DEFAULT_LOCALE_HOME,
  "/surah",
  "/manifest.webmanifest",
  // Day mode is the default; other posters are cached on first use (CACHE_FIRST_PATTERNS).
  "/quran-hero-light-poster-640.webp",
  "/brand/logo-80.webp",
  "/brand/logo-128.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

const CACHE_FIRST_PATTERNS = [/^\/_next\/static\//, /^\/icons\//, /\.(?:woff2|png|jpe?g|svg|webp)$/];

// Downloaded data, on this site or a data CDN. Only the in-app downloader
// stores these, so the cache never grows without the reader asking.
const DATA_PATTERNS = [/\/quran\/translations\//, /\/quran\/timings\//, /^\/api\/tafseer\//];
const AUDIO_PATTERN = /\.mp3$/;
// With or without a locale prefix: /admin-dashboard, /bn/admin-dashboard.
const ADMIN_PATH_PATTERN = /^\/(?:[a-z-]+\/)?admin-dashboard(?:\/|$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      // cache: "reload" skips the browser's HTTP cache, so the new worker
      // never stores a page from the previous deploy.
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([PAGE_CACHE, ASSET_CACHE, DATA_CACHE, PREFS_CACHE]);

  event.waitUntil(
    caches
      .keys()
      // Exact match, not startsWith: "noor-1.1" must not keep "noor-1.10-pages".
      .then((keys) => Promise.all(keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isRscRequest(request, url) {
  return request.headers.has("RSC") || url.searchParams.has("_rsc");
}

/**
 * The Cache API ignores Cache-Control, so the worker must honour it itself.
 * A page marked private or no-store (the admin dashboard, anything made for
 * one signed-in person) would otherwise stay on the device after sign-out
 * and be shown offline to the next person using it.
 */
function isShareablePage(response) {
  const cacheControl = response.headers.get("Cache-Control") ?? "";
  return !/\b(?:private|no-store)\b/i.test(cacheControl);
}

async function cachedPage(cache, request) {
  // ignoreSearch: "?mode=ai" is read in the browser, so it is the same HTML.
  return (
    (await cache.match(request, { ignoreVary: true })) ??
    (await cache.match(request, { ignoreVary: true, ignoreSearch: true }))
  );
}

function localeOf(pathname) {
  const first = pathname.split("/")[1] ?? "";
  return LOCALES.has(first) ? first : null;
}

async function preferredLocale() {
  try {
    const stored = await (await caches.open(PREFS_CACHE)).match(LOCALE_PREF_PATH);
    const locale = stored ? (await stored.text()).trim() : "";
    return LOCALES.has(locale) && locale !== DEFAULT_LOCALE ? locale : null;
  } catch {
    return null;
  }
}

/**
 * The same rule as proxy.ts, here so it also holds offline and before the
 * cached English page could be shown: an unprefixed URL ("/", the app
 * shortcuts) opens in the reader's chosen language.
 */
async function localeRedirect(url) {
  if (localeOf(url.pathname) || /\.[a-z0-9]+$/i.test(url.pathname)) return null;

  const locale = await preferredLocale();
  if (!locale) return null;

  const path = url.pathname === "/" ? "" : url.pathname;
  return Response.redirect(`${url.origin}/${locale}${path}${url.search}`, 302);
}

/** A plain page with no app code, so it can never disagree with its URL. */
function offlinePage() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Noor</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#000;color:#f5f5f7;font-family:system-ui,sans-serif;text-align:center">
<main style="padding:24px;max-width:420px"><h1 style="font-size:22px;margin:0 0 8px">You're offline</h1>
<p style="opacity:.7;line-height:1.5;margin:0 0 20px">This page isn't on your device yet. Connect to the internet, or download the Quran in Settings › Offline.</p>
<a href="" style="display:inline-block;padding:10px 20px;border-radius:999px;border:1px solid #333;color:inherit;text-decoration:none">Try again</a></main></body></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

/**
 * Offline and this page was never downloaded. Go to the home page of the
 * same language when it is on the device, else show the offline page.
 *
 * Never answer with another page's HTML at this URL (the old fallback served
 * the English home at /bn/...): Next.js then hydrates a page that does not
 * match its address, which showed the "Something went wrong" screen.
 */
async function offlineFallback(cache, url) {
  const locale = localeOf(url.pathname);
  const home = locale ? `/${locale}` : DEFAULT_LOCALE_HOME;

  if (url.pathname !== home && (await cache.match(home, { ignoreVary: true }))) {
    return Response.redirect(`${url.origin}${home}`, 302);
  }
  return offlinePage();
}

/**
 * Stale-while-revalidate, like an installed app: a page on the device opens
 * at once, with no wait for the network, and the network refreshes the copy
 * in the background for next time. The page cache belongs to this app
 * version, so the HTML always matches the JS chunks of this build.
 */
async function navigation(event, url) {
  const redirect = await localeRedirect(url);
  if (redirect) return redirect;

  const { request } = event;
  const cache = await caches.open(PAGE_CACHE);

  const network = fetch(request).then((response) => {
    if (response.ok && isShareablePage(response)) cache.put(request, response.clone());
    return response;
  });

  const cached = await cachedPage(cache, request);
  if (cached) {
    event.waitUntil(network.catch(() => {}));
    return cached;
  }

  try {
    return await network;
  } catch {
    return offlineFallback(cache, url);
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function downloadedOrNetwork(request) {
  const cache = await caches.open(DATA_CACHE);
  return (await cache.match(request.url, { ignoreVary: true })) ?? fetch(request);
}

/** Same logic as src/lib/offline/range.ts (unit-tested there). */
function parseRange(header, size) {
  const match = header?.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!match || size <= 0) return null;

  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return null;

  if (rawStart === "") {
    const suffix = Number(rawEnd);
    if (suffix === 0) return null;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }

  const start = Number(rawStart);
  const end = rawEnd === "" ? size - 1 : Math.min(Number(rawEnd), size - 1);
  if (start >= size || end < start) return null;
  return { start, end };
}

/**
 * A downloaded ayah, served from the device. Audio players ask for byte
 * ranges, and Safari plays only a proper 206 answer, so the stored file is
 * sliced here. Not downloaded: the request goes to the network as usual.
 */
async function downloadedAudio(request) {
  const cache = await caches.open(DATA_CACHE);
  const cached = await cache.match(request.url, { ignoreVary: true });
  if (!cached) return fetch(request);

  const blob = await cached.blob();
  const type = cached.headers.get("Content-Type") ?? "audio/mpeg";
  const range = parseRange(request.headers.get("range"), blob.size);

  if (!range) {
    return new Response(blob, {
      status: 200,
      headers: { "Content-Type": type, "Content-Length": String(blob.size), "Accept-Ranges": "bytes" },
    });
  }

  const part = blob.slice(range.start, range.end + 1);
  return new Response(part, {
    status: 206,
    headers: {
      "Content-Type": type,
      "Content-Length": String(part.size),
      "Content-Range": `bytes ${range.start}-${range.end}/${blob.size}`,
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Audio may be cross-origin (the recitation CDN) and is usually a Range request.
  if (AUDIO_PATTERN.test(url.pathname)) {
    event.respondWith(downloadedAudio(request));
    return;
  }

  if (DATA_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
    event.respondWith(downloadedOrNetwork(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Range requests (video seeking) return 206, which the Cache API cannot store.
  if (request.headers.has("range")) return;

  // RSC payloads are tied to a build; serving a stale one breaks hydration.
  if (isRscRequest(request, url)) return;

  // Operator pages never go near the cache, whatever headers they carry.
  if (ADMIN_PATH_PATTERN.test(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(navigation(event, url));
    return;
  }

  if (CACHE_FIRST_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
    event.respondWith(cacheFirst(request));
  }
});
