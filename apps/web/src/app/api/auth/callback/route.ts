import { NextResponse, type NextRequest } from "next/server";

import { SITE_URL } from "@/config/site-url";
import { safeReturnPath } from "@/lib/security/safe-return-path";
import { createSessionSupabase } from "@/lib/supabase/server";

/**
 * Google sends the visitor back here after they pick their account
 * (OAuth "authorization code" flow, with PKCE). The one-time code is swapped
 * for a session, which Supabase stores in cookies, and the visitor returns to
 * the page they started from.
 *
 * Lives under /api so proxy.ts does not prefix it with a locale.
 */

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // Behind nginx the server sees itself as http://localhost:3000, so the
  // request's own origin would send signed-in visitors to localhost. In
  // production the public address is used instead (src/config/site-url.ts).
  const origin = process.env.NODE_ENV === "production" ? SITE_URL : request.nextUrl.origin;
  const code = searchParams.get("code");
  // Same-site paths only: otherwise ?next= would make login an open redirect
  // to any site (used in phishing). See safe-return-path.ts for the tricks.
  const next = safeReturnPath(searchParams.get("next")) ?? "/";

  if (code) {
    const supabase = await createSessionSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  // Cancelled, expired or reused code: back to the login page with a flag.
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", "1");
  return NextResponse.redirect(loginUrl);
}
