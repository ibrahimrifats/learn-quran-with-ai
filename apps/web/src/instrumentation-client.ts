import * as Sentry from "@sentry/nextjs";

import { sentryOptions } from "@/lib/monitoring/sentry-options";

/**
 * Runs in the browser before the app becomes interactive. Reports uncaught
 * errors and unhandled promise rejections. Session Replay is deliberately
 * not enabled: it records the screen, which is heavier and more invasive
 * than this project needs.
 */
Sentry.init(sentryOptions);

/** Lets Sentry time client-side navigations between pages. */
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
