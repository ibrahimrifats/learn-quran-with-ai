import * as Sentry from "@sentry/nextjs";

import { sentryOptions } from "@/lib/monitoring/sentry-options";

/**
 * Runs once when a server instance starts (Next.js instrumentation hook).
 * Starts Sentry for whichever runtime this is: Node.js or Edge.
 */
export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" || process.env.NEXT_RUNTIME === "edge") {
    Sentry.init(sentryOptions);
  }
}

/** Reports errors thrown while rendering Server Components, Route Handlers and the proxy. */
export const onRequestError = Sentry.captureRequestError;
