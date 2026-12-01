// import { NextResponse, type NextRequest } from "next/server";

// export function proxy(request: NextRequest) {
//   return NextResponse.next();
// }


import { NextResponse, type NextRequest } from "next/server";
import { SUPPORTED_LOCALE_CODES } from "@/config/languages";

const LOCALES = SUPPORTED_LOCALE_CODES;

const DEFAULT_LOCALE = "en";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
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
  // monitoring: the Sentry tunnel (next.config.ts) must not get a locale prefix.
  matcher: ["/((?!_next|api|monitoring|brand|icons|.*\\..*).*)"],
};