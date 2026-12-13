/**
 * Decides whether a request to /api/* may reach our code. Pure function (no
 * Next imports) so it is unit-tested without a server.
 *
 * Rule: only pages served from our own domain may call our API. Visitors on
 * our site are never affected; other websites, and forged cross-site form
 * posts (CSRF), are refused before any route code runs.
 *
 * Limits: this stops browsers acting for another site. A script on someone's
 * own machine can send any header, so it is not a rate limit or an auth check.
 */

const SAFE_METHODS = new Set(["GET", "HEAD"]);

/** Server-to-server or provider redirects that never carry our site's Origin. */
const EXEMPT_PREFIXES = [
  "/api/stripe/webhook", // Stripe calls us; the route verifies Stripe's signature.
  "/api/mobile/v1", // Native mobile apps send no browser Origin; mobile-guard verifies app tokens.
];

/** Browser navigations from another site are expected here (OAuth redirect back to us). */
const CROSS_SITE_NAVIGATION_PREFIXES = ["/api/auth/callback"];

export interface GuardInput {
  method: string;
  pathname: string;
  /** Host the request was sent to, e.g. "learnquranwithai.org" or "localhost:3000". */
  host: string;
  origin: string | null;
  secFetchSite: string | null;
  /** Public site origin from config, so www/apex and previews can be listed once. */
  siteOrigin: string;
}

export type GuardResult = { allowed: true } | { allowed: false; reason: string };

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

function isOwnOrigin(origin: string, host: string, siteOrigin: string) {
  const originHost = hostOf(origin);
  if (!originHost) return false;
  return originHost === host || originHost === hostOf(siteOrigin);
}

const startsWithAny = (pathname: string, prefixes: string[]) =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export function checkApiRequest(input: GuardInput): GuardResult {
  const { method, pathname, host, origin, secFetchSite, siteOrigin } = input;

  if (startsWithAny(pathname, EXEMPT_PREFIXES)) return { allowed: true };

  const isNavigationAllowed = startsWithAny(pathname, CROSS_SITE_NAVIGATION_PREFIXES);

  // Browsers say who started the request. "cross-site" is another website.
  if (secFetchSite === "cross-site" && !isNavigationAllowed) {
    return { allowed: false, reason: "cross-site request" };
  }

  // A foreign Origin (CORS fetch, preflight) is refused for every method.
  if (origin && origin !== "null" && !isOwnOrigin(origin, host, siteOrigin)) {
    return { allowed: false, reason: "foreign origin" };
  }

  // Anything that changes data must say it comes from us. "null" (sandboxed
  // frames, some redirects) is not us either.
  if (!SAFE_METHODS.has(method.toUpperCase()) && !isNavigationAllowed) {
    if (!origin || !isOwnOrigin(origin, host, siteOrigin)) {
      return { allowed: false, reason: "missing or foreign origin on a write" };
    }
  }

  return { allowed: true };
}
