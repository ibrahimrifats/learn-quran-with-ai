import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { isSupabaseConfigured, supabaseConfig } from "./config";

let client: SupabaseClient | null = null;

/**
 * The browser's Supabase client, created once and shared (singleton), so
 * every component sees the same session. It keeps the session in cookies,
 * which lets the server's OAuth callback and future server code read it.
 *
 * Returns null when Supabase is not configured.
 */
export function getBrowserSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  client ??= createBrowserClient(supabaseConfig.url, supabaseConfig.publishableKey);
  return client;
}
