import { execSync } from "node:child_process";

import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

import packageJson from "./package.json" with { type: "json" };

/**
 * A new id on every deploy, so installed apps drop the old pages and the
 * service worker updates without anyone bumping a version by hand. The
 * deploy script passes "<timestamp>-<commit>" (a redeploy of the same commit
 * with new env values still counts as new); otherwise the commit is used.
 * Never Date.now() here: Next.js loads this file in several processes, and
 * they must all agree on the id.
 */
function readBuildId() {
  if (process.env.NEXT_PUBLIC_BUILD_ID) return process.env.NEXT_PUBLIC_BUILD_ID;
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || "dev";
  } catch {
    return "dev";
  }
}

const buildId = readBuildId();

/**
 * Cross-origin isolation gives the page SharedArrayBuffer, which the
 * recitation model's multi-threaded engine needs (`threads: 'auto'`). It is on
 * every page, not just the reader, because client-side navigation keeps the
 * headers of the first page loaded. `credentialless` (not `require-corp`) keeps
 * no-cors loads such as EveryAyah audio working, sent without cookies; Safari
 * ignores it and simply stays on one thread. CROSS_ORIGIN_ISOLATION=off at
 * build time removes both headers.
 */
const isolation = process.env.CROSS_ORIGIN_ISOLATION !== "off";
const isolationHeaders = isolation
  ? [
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
    ]
  : [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }];

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId,
    // The human release number Quran Lab sees per report. package.json is the
    // one place to bump it, so the server's env file can never fall behind.
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  // Version skew protection: a tab still running the previous deploy that
  // navigates gets a full reload instead of mixing old and new code.
  deploymentId: buildId,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Keep pages the reader already opened in the in-memory client cache, so
    // going back to a surah (or to the list) is instant instead of a new
    // server round trip. Surah pages are the same for everyone and change at
    // most daily, so minutes-old copies are safe; router.refresh() still
    // fetches fresh data where a screen needs it.
    staleTimes: { dynamic: 300, static: 1800 },
  },
  // 153 MB of Quran JSON would blow the serverless size limit if traced into
  // server bundles. It is served from public/ (CDN) or NEXT_PUBLIC_QURAN_DATA_BASE_URL.
  outputFileTracingExcludes: {
    "/*": ["public/quran/**/*"],
  },
  async headers() {
    // Static public images have no content hash in their URL, so a changed
    // image must get a new file name to bypass the 30-day browser cache.
    const staticImageHeaders = [
      { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=604800" },
    ];

    return [
      {
        // Static headers (not set in proxy.ts) so pages stay cacheable.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Nobody else may frame Noor (clickjacking).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          ...isolationHeaders,
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          // The mic is the product; camera, location and the rest are never used.
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=(self)" },
          // public/sw.js compares this on a cached page and its fresh copy to spot a new deploy.
          { key: "X-Noor-Build", value: buildId },
        ],
      },
      { source: "/quran-hero-:name.webp", headers: staticImageHeaders },
      { source: "/brand/:path*", headers: staticImageHeaders },
      { source: "/flags/:path*", headers: staticImageHeaders },
      { source: "/icons/:path*", headers: staticImageHeaders },
      { source: "/og/:path*", headers: staticImageHeaders },
      {
        // Quran JSON (translations, Arabic, names) is read-only between
        // deploys: browsers keep it a day and CDNs serve it a week while
        // refreshing in the background, so repeat reads never hit the server.
        source: "/quran/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" }],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Sentry wraps the config to upload source maps at build time (readable stack
// traces) when SENTRY_AUTH_TOKEN is set. Without it, the build skips upload.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Error reports go through /monitoring on our own domain, so ad blockers
  // that block sentry.io do not hide real bugs. Excluded in src/proxy.ts.
  tunnelRoute: "/monitoring",
});
