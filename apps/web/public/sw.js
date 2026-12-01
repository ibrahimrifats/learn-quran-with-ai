/**
 * The app version arrives in the worker's own URL (/sw.js?v=0.2.0, set by
 * service-worker-register.tsx from NEXT_PUBLIC_APP_VERSION). A new version
 * is a new URL, so the browser installs a new worker, and `activate` below
 * deletes every cache from older versions.
 *
 * The recitation model is NOT in these caches: the TajweedFormer SDK keeps
 * it in Quran Lab's frame, on Quran Lab's origin, which this worker cannot
 * touch. A version bump never forces the 55 MB model to download again.
 */
const APP_VERSION = new URL(self.location.href).searchParams.get("v") ?? "dev";
const CACHE_VERSION = `noor-${APP_VERSION}`;
const DEFAULT_LOCALE_HOME = "/";
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;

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

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          // Exact match, not startsWith: "noor-1.1" must not keep "noor-1.10-pages".
          keys
            .filter((key) => key !== PAGE_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isRscRequest(request, url) {
  return request.headers.has("RSC") || url.searchParams.has("_rsc");
}

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);

  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? (await cache.match(DEFAULT_LOCALE_HOME)) ?? Response.error();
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

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Range requests (video seeking) return 206, which the Cache API cannot store.
  if (request.headers.has("range")) return;

  // RSC payloads are tied to a build; serving a stale one breaks hydration.
  if (isRscRequest(request, url)) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (CACHE_FIRST_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
    event.respondWith(cacheFirst(request));
  }
});
