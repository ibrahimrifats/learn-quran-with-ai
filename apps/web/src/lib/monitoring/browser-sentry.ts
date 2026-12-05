import { sentryOptions } from "./sentry-options";

type SentryModule = typeof import("@sentry/nextjs");

let loading: Promise<SentryModule | null> | null = null;
let loaded: SentryModule | null = null;

/**
 * The Sentry browser SDK is about 370 KB of JavaScript. Imported at the top
 * of instrumentation-client it was parsed on every page before the app
 * became interactive (a late LCP and slower first taps). It is loaded here
 * once, on demand, and initialised then. Without a DSN it is never loaded.
 */
export function loadSentry(): Promise<SentryModule | null> {
  if (!sentryOptions.enabled) return Promise.resolve(null);

  loading ??= import("@sentry/nextjs")
    .then((Sentry) => {
      Sentry.init(sentryOptions);
      loaded = Sentry;
      return Sentry;
    })
    .catch(() => null);

  return loading;
}

/** Sentry if it has finished loading, else null: for calls that must stay synchronous. */
export function loadedSentry() {
  return loaded;
}

export function reportError(error: unknown) {
  void loadSentry().then((Sentry) => Sentry?.captureException(error));
}
