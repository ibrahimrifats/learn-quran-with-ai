/**
 * The app version arrives in the worker's own URL (/sw.js?v=0.2.0, set by
 * service-worker-register.tsx from NEXT_PUBLIC_APP_VERSION). A new version
 * is a new URL, so the browser installs a new worker, and `activate` below
 * deletes the page and asset caches of older versions.
 *
 * Two things survive an update on purpose:
 *  - The recitation model. The TajweedFormer SDK keeps it in Quran Lab's
 *    frame, on Quran Lab's origin, which this worker cannot touch.
 *  - DATA_CACHE: what the reader downloaded (translations, tafseer, audio).
 *    It does not depend on the code, so an update never re-downloads it.
 *
 * Cache names must match src/lib/offline/cache-names.ts.
 */
const APP_VERSION = new URL(self.location.href).searchParams.get("v") ?? "dev";
const CACHE_VERSION = `noor-${APP_VERSION}`;
const DEFAULT_LOCALE_HOME = "/";
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const DATA_CACHE = "noor-data-v1";

/** On a slow network, a page already on the device is shown after this long. */
const NAVIGATION_TIMEOUT_MS = 3000;

const PRECACHE_URLS = [
  DEFAULT_LOCALE_HOME,
  "/surah",
  "/manifest.webmanifest",
  "/quran-hero-poster.jpg",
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
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([PAGE_CACHE, ASSET_CACHE, DATA_CACHE]);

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

function timeout(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

async function cachedPage(cache, request) {
  // ignoreSearch: "?mode=ai" is read in the browser, so it is the same HTML.
  return (
    (await cache.match(request, { ignoreVary: true })) ??
    (await cache.match(request, { ignoreVary: true, ignoreSearch: true }))
  );
}

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);

  const network = fetch(request).then((response) => {
    if (response.ok && isShareablePage(response)) cache.put(request, response.clone());
    return response;
  });

  try {
    // Fresh HTML when the network answers in time; otherwise the copy on the
    // device, while the network keeps going and refreshes the cache.
    const first = await Promise.race([network, timeout(NAVIGATION_TIMEOUT_MS)]);
    if (first) return first;

    const cached = await cachedPage(cache, request);
    if (cached) {
      network.catch(() => {});
      return cached;
    }
    return await network;
  } catch {
    return (await cachedPage(cache, request)) ?? (await cache.match(DEFAULT_LOCALE_HOME)) ?? Response.error();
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
    event.respondWith(networkFirst(request));
    return;
  }

  if (CACHE_FIRST_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
    event.respondWith(cacheFirst(request));
  }
});
