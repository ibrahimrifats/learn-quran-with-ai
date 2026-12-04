import "server-only";

import { notFound } from "next/navigation";

import { createSessionSupabase } from "@/lib/supabase/server";

/** Pure rule, tested on its own: fail closed on anything unexpected. */
export function isAdminUser(
  user: { email?: string | null; email_confirmed_at?: string | null } | null,
  adminEmail: string | undefined,
): boolean {
  const admin = adminEmail?.trim().toLowerCase();
  if (!admin || !user?.email || !user.email_confirmed_at) return false;
  return user.email.trim().toLowerCase() === admin;
}

/** True only for the verified admin. Never throws: any failure means "not admin". */
export async function getIsAdmin(): Promise<boolean> {
  try {
    const supabase = await createSessionSupabase();
    // getUser() asks Supabase to validate the token, so a forged cookie fails.
    const { data } = await supabase.auth.getUser();
    return isAdminUser(data.user, process.env.ADMIN_EMAIL);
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
