import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 153 MB of Quran JSON would blow the serverless size limit if traced into
  // server bundles. It is served from public/ (CDN) or NEXT_PUBLIC_QURAN_DATA_BASE_URL.
  outputFileTracingExcludes: {
    "/*": ["public/quran/**/*"],
  },
  experimental: {
    useOffline: true,
  },
  async headers() {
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
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          // The mic is the product; camera, location and the rest are never used.
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=(self)" },
        ],
      },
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
