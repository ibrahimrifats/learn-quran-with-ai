import type { init } from "@sentry/nextjs";

type SentryOptions = NonNullable<Parameters<typeof init>[0]>;

/**
 * Settings shared by the browser, Node and Edge Sentry clients, so error
 * tracking behaves the same everywhere.
 *
 * Off when NEXT_PUBLIC_SENTRY_DSN is empty: contributors without a Sentry
 * account get no errors and no network calls.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

export const sentryOptions = {
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_APP_VERSION,

  // Privacy: send the error and where it happened, nothing about the person.
  // Sentry collects user info, cookies, headers and bodies by default; all
  // are off. Query strings are limited to "mode" because the OAuth callback
  // URL carries a one-time login code (?code=) that must never leave the site.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: { allow: ["mode"] },
  },

  // Performance traces for 10% of page loads in production: enough to spot
  // slow pages, without the cost of tracing every visit.
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1,
} satisfies SentryOptions;
