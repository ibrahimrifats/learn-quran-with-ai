import { loadSentry, loadedSentry } from "@/lib/monitoring/browser-sentry";

/**
 * Runs in the browser before the app becomes interactive. Reports uncaught
 * errors and unhandled promise rejections. Session Replay is deliberately
 * not enabled: it records the screen, which is heavier and more invasive
 * than this project needs.
 *
 * Sentry itself loads once the page is idle (see browser-sentry.ts). Errors
 * thrown before that are held here and sent as soon as it is ready, so none
 * are lost; after that Sentry's own handlers take over.
 */
const earlyErrors: unknown[] = [];
const holdError = (event: ErrorEvent) => earlyErrors.push(event.error ?? event.message);
const holdRejection = (event: PromiseRejectionEvent) => earlyErrors.push(event.reason);

const startSentry = () => {
  void loadSentry().then((Sentry) => {
    window.removeEventListener("error", holdError);
    window.removeEventListener("unhandledrejection", holdRejection);
    earlyErrors.splice(0).forEach((error) => Sentry?.captureException(error));
  });
};

window.addEventListener("error", holdError);
window.addEventListener("unhandledrejection", holdRejection);

if ("requestIdleCallback" in window) window.requestIdleCallback(startSentry, { timeout: 4000 });
else setTimeout(startSentry, 2000);

/** Lets Sentry time client-side navigations between pages (once it has loaded). */
export function onRouterTransitionStart(
  ...args: Parameters<typeof import("@sentry/nextjs").captureRouterTransitionStart>
) {
  loadedSentry()?.captureRouterTransitionStart(...args);
}
