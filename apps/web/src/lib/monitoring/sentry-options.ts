import type { init } from "@sentry/nextjs";

type SentryOptions = NonNullable<Parameters<typeof init>[0]>;

/**
 * Settings shared by the browser, Node and Edge Sentry clients, so error
 * tracking behaves the same everywhere.
 *
 * Off when NEXT_PUBLIC_SENTRY_DSN is empty: contributors without a Sentry
 * account get no errors and no network calls. Also off in `pnpm dev`: a
 * half-saved file there raised 40+ issues that no reader ever saw.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/**
 * Browser noise that is not a bug in this app, added to Sentry's own list
 * (which already drops the newer ResizeObserver wording). Patterns are
 * anchored so a real error that merely mentions these words still reports.
 */
export const ignoredBrowserErrors = [
  // Older Chrome / Android WebView wording of a harmless layout warning:
  // fired on window "error" with no Error object, and pages render fine.
  /^ResizeObserver loop limit exceeded$/,
  // iOS in-app browsers (Facebook, Instagram, Google app…) inject a script
  // that calls window.webkit.messageHandlers; it throws outside their app.
  /^undefined is not an object \(evaluating 'window\.webkit\.messageHandlers'\)$/,
];

export const sentryOptions = {
  dsn,
  enabled: Boolean(dsn) && process.env.NODE_ENV === "production",
  environment: process.env.NODE_ENV,
  // No `release` here: Sentry's build plugin names each release after the git
  // commit and uploads the source maps under that name. The app version
  // (package.json) is the same for many deploys and would break that match.
  ignoreErrors: ignoredBrowserErrors,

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
