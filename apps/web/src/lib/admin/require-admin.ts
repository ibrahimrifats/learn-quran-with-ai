import "server-only";

import { notFound } from "next/navigation";

import { createSessionSupabase } from "@/lib/supabase/server";

/**
 * The admin is whoever has `app_metadata.role = "admin"` in Supabase.
 * app_metadata (unlike user_metadata) can be changed only with the secret
 * key or SQL, never by the user, so the role cannot be claimed by signing up
 * with someone's email. Granted with SQL: see supabase/README.md.
 *
 * Pure rule, tested on its own: fail closed on anything unexpected.
 */
export function isAdminUser(user: { app_metadata?: Record<string, unknown> | null } | null): boolean {
  return user?.app_metadata?.role === "admin";
}

/** True only for the verified admin. Never throws: any failure means "not admin". */
export async function getIsAdmin(): Promise<boolean> {
  try {
    const supabase = await createSessionSupabase();
    // getUser() asks Supabase to validate the token and returns the current
    // app_metadata, so a forged cookie fails and a removed role ends at once.
    const { data } = await supabase.auth.getUser();
    return isAdminUser(data.user);
  } catch {
    return false;
  }
}

/**
 * Gate for admin pages. Anyone who is not the admin gets the normal 404, so
 * the page's existence is not revealed.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await getIsAdmin())) notFound();
}
