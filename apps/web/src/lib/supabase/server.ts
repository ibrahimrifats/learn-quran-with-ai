import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { supabaseConfig } from "./config";

/**
 * Supabase client that acts as the signed-in visitor (reads and writes the
 * auth cookies). Reading cookies makes a route dynamic, so use it only where
 * the visitor matters: the OAuth callback, and later per-user pages.
 */
export async function createSessionSupabase(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  return createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
      },
    },
  });
}

let publicClient: SupabaseClient | null = null;

/**
 * Anonymous client for public data (surahs, translations list). It sends no
 * cookies, so its results are the same for everyone and can be cached with
 * "use cache", which keeps pages fully server-rendered and fast.
 */
export function getPublicSupabase(): SupabaseClient {
  publicClient ??= createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return publicClient;
}
