import { NextResponse, type NextRequest } from "next/server";

import { createSessionSupabase } from "@/lib/supabase/server";

/**
 * Google sends the visitor back here after they pick their account
 * (OAuth "authorization code" flow, with PKCE). The one-time code is swapped
 * for a session, which Supabase stores in cookies, and the visitor returns to
 * the page they started from.
 *
 * Lives under /api so proxy.ts does not prefix it with a locale.
 */

/**
 * Only same-site paths are allowed as the return address. Without this
 * check, a link like ?next=https://evil.example would turn the login into a
 * redirect to any site (an "open redirect", used in phishing).
 */
function safeReturnPath(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeReturnPath(searchParams.get("next"));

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
