"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { getBrowserSupabase } from "@/lib/supabase/browser";

/**
 * The signed-in user, or null. Read in the browser from the auth cookie (no
 * network call), and kept in sync across tabs when the user logs in or out.
 *
 * Shared by every component that needs the user, so the session logic lives
 * in one place (DRY) instead of being repeated in each.
 */
export function useAuthUser(): User | null {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));

    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  return user;
}
