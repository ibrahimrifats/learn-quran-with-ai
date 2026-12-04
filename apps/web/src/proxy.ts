import { NextResponse, type NextRequest } from "next/server";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { SITE_URL } from "@/config/site-url";
import { checkApiRequest } from "@/lib/security/api-guard";

const LOCALES = SUPPORTED_LOCALE_CODES;

const DEFAULT_LOCALE = "en";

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

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/api" || pathname.startsWith("/api/")) return guardApi(request);

  const firstSegment = pathname.split("/")[1];

  if (firstSegment === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (LOCALES.includes(firstSegment)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Pages get locale routing; /api gets the same-origin guard. The Sentry tunnel
  // (/monitoring), static files and assets are left alone.
  matcher: ["/api/:path*", "/((?!_next|api|monitoring|brand|icons|.*\\..*).*)"],
};
