"use client";

import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import { loadBrowserSupabase } from "@/lib/supabase/browser";

let currentUser: User | null = null;
let hasStarted = false;
const listeners = new Set<() => void>();

function setUser(user: User | null) {
  currentUser = user;
  listeners.forEach((listener) => listener());
}

/** One session read and one auth subscription for the whole app, however many components ask. */
function startWatchingSession() {
  if (hasStarted) return;
  hasStarted = true;

  void loadBrowserSupabase().then((supabase) => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
  });
}

function subscribe(listener: () => void) {
  startWatchingSession();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The signed-in user, or null. Read in the browser from the auth cookie (no
 * network call), and kept in sync across tabs when the user logs in or out.
 *
 * A shared store (useSyncExternalStore): the header, the nav, the profile
 * prompt and the last-seen tracker all read the same value instead of each
 * opening its own Supabase subscription.
 */
export function useAuthUser(): User | null {
  return useSyncExternalStore(
    subscribe,
    () => currentUser,
    () => null,
  );
}
