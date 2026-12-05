import type { SupabaseClient } from "@supabase/supabase-js";

import { isSupabaseConfigured, supabaseConfig } from "./config";

let client: Promise<SupabaseClient | null> | null = null;

/** Whether sign-in exists at all, known without loading the Supabase code. */
export const isBrowserSupabaseConfigured = isSupabaseConfigured;

/**
 * The browser's Supabase client, created once and shared (singleton), so
 * every component sees the same session. It keeps the session in cookies,
 * which lets the server's OAuth callback and future server code read it.
 *
 * Loaded on first use, not with the page: the Supabase code is about
 * 260 KB, and the layout's account components used to put it on every page
 * before anything was interactive. Resolves to null when Supabase is not
 * configured.
 */
export function loadBrowserSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);

  client ??= import("@supabase/ssr").then(({ createBrowserClient }) =>
    createBrowserClient(supabaseConfig.url, supabaseConfig.publishableKey),
  );
  return client;
}
