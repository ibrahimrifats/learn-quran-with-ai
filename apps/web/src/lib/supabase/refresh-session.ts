import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";

import { isSupabaseConfigured, supabaseConfig } from "./config";

export interface RenewedSession {
  /** Request headers with the renewed cookies, for the page about to render. */
  headers: Headers;
  /** Sends the renewed cookies to the browser too. */
  applyTo(response: NextResponse): NextResponse;
}

/**
 * Renews an expired login before a page renders. A page may read cookies but
 * not write them, so a token renewed there would be lost, and Supabase then
 * treats the browser's old one as stolen. For the proxy only.
 */
export async function refreshSession(request: NextRequest): Promise<RenewedSession> {
  const renewed: { name: string; value: string; options: object }[] = [];

  if (isSupabaseConfigured) {
    const supabase = createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies) => {
          for (const { name, value, options } of cookies) {
            request.cookies.set(name, value);
            renewed.push({ name, value, options });
          }
        },
      },
    });
    // Renews only when the token is about to expire. A failure means "signed out" to the page.
    await supabase.auth.getSession().catch(() => null);
  }

  return {
    headers: new Headers(request.headers),
    applyTo(response) {
      for (const { name, value, options } of renewed) response.cookies.set(name, value, options);
      if (renewed.length > 0) response.headers.set("Cache-Control", "private, no-store");
      return response;
    },
  };
}
