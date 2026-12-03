import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { supabaseConfig } from "./config";

let adminClient: SupabaseClient | null = null;

/**
 * Supabase client with the SECRET key: it bypasses Row Level Security.
 * Server-only, and only for code that has already verified the admin
 * (`requireAdmin`). Never export it to a component or a public route.
 */
export function getAdminSupabase(): SupabaseClient | null {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseConfig.url || !secretKey) return null;

  adminClient ??= createClient(supabaseConfig.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}
