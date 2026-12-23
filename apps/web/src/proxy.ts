import { NextResponse, type NextRequest } from "next/server";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { SITE_URL } from "@/config/site-url";
import { DEFAULT_LOCALE, LOCALE_COOKIE, withLocale } from "@/lib/locale-path";
import { checkApiRequest } from "@/lib/security/api-guard";
import { refreshSession } from "@/lib/supabase/refresh-session";

const LOCALES = SUPPORTED_LOCALE_CODES;
/** Pages kept in English only (indexed at their unprefixed canonical URLs). */
const ENGLISH_ONLY_PATHS = new Set(["/leaderboard", "/who-built-it", "/privacy-policy"]);

/** The only page rendered for a signed-in visitor; a page itself cannot renew their session. */
const ADMIN_PATH = "/admin-dashboard";

/** Only our own pages may call /api. Everything else gets a bare 403. */
function guardApi(request: NextRequest) {
  const result = checkApiRequest({
    method: request.method,
    pathname: request.nextUrl.pathname,
    host: request.nextUrl.host,
    origin: request.headers.get("origin"),
    secFetchSite: request.headers.get("sec-fetch-site"),
    siteOrigin: SITE_URL,
  });

  if (result.allowed) return NextResponse.next();

  // No reason in the body: it would only help someone probing the guard.
  return new NextResponse(null, { status: 403, headers: { "Cache-Control": "no-store" } });
}

export async function proxy(request: NextRequest) {
  if (!request.nextUrl.pathname.endsWith(ADMIN_PATH)) return route(request);
  const renewed = await refreshSession(request);
  return renewed.applyTo(route(request, renewed.headers));
}

/** `headers`: what the page should receive instead of the browser's own headers. */
function route(request: NextRequest, headers?: Headers) {
  const forwarded = headers && { request: { headers } };
  const { pathname } = request.nextUrl;

  if (pathname === "/api" || pathname.startsWith("/api/")) return guardApi(request);

  const firstSegment = pathname.split("/")[1];

  if (firstSegment === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (LOCALES.includes(firstSegment)) {
    const restPath = pathname.slice(firstSegment.length + 1) || "/";
    if (ENGLISH_ONLY_PATHS.has(restPath)) {
      const url = request.nextUrl.clone();
      url.pathname = restPath;
      return NextResponse.redirect(url, 308);
    }
    return NextResponse.next(forwarded);
  }

  // English-only pages stay at their unprefixed URL regardless of the reader's locale cookie.
  if (ENGLISH_ONLY_PATHS.has(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${DEFAULT_LOCALE}${pathname}`;
    return NextResponse.rewrite(url);
  }

  // A reader who picked a language (the switcher sets the cookie) opens the
  // installed app at "/" and must land in that language, not English. Only
  // unprefixed URLs are redirected, so a link to another language still works.
  // Only real page loads: the offline downloader and RSC requests fetch exact
  // URLs and must get exactly those pages back.
  const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
  const isPageLoad = request.headers.get("sec-fetch-mode") === "navigate";
  if (isPageLoad && preferred && preferred !== DEFAULT_LOCALE && LOCALES.includes(preferred)) {
    const url = request.nextUrl.clone();
    url.pathname = withLocale(preferred, pathname);
    // 307 and no-store: the target depends on this reader's cookie, so no
    // browser or CDN may remember it for anyone else.
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url, forwarded);
}

export const config = {
  // Pages get locale routing; /api gets the same-origin guard. The Sentry tunnel
  // (/monitoring), static files and assets are left alone.
  matcher: ["/api/:path*", "/((?!_next|api|monitoring|brand|icons|.*\\..*).*)"],
};
