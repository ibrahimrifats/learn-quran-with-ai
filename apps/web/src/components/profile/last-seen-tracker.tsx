"use client";

import { useEffect, useRef } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { scheduleIdleTask } from "@/lib/offline/idle-task";
import { touchLastSeen } from "@/lib/profile/profile-api";
import { loadBrowserSupabase } from "@/lib/supabase/browser";

const MIN_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Records "last seen" for signed-in users: when the page opens and when the
 * tab becomes visible again. Renders nothing.
 *
 * Throttled twice: here (no request within 5 minutes of the last one) and in
 * the database function (no write within 5 minutes), so an open tab never
 * floods the database however many users are online.
 */
export function LastSeenTracker() {
  const user = useAuthUser();
  const lastPingRef = useRef(0);

  useEffect(() => {
    if (!user) return;

    const ping = () => {
      const now = Date.now();
      if (document.visibilityState !== "visible" || now - lastPingRef.current < MIN_INTERVAL_MS) return;
      lastPingRef.current = now;
      // Best effort: a failed ping must never disturb the reader.
      void loadBrowserSupabase()
        .then((supabase) => supabase && touchLastSeen(supabase))
        .catch(() => {});
    };

    // Defer the initial ping until the browser is idle so loading Supabase
    // never competes with first paint or first taps right after navigation.
    const cancelIdle = scheduleIdleTask(ping, 4000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      cancelIdle();
      document.removeEventListener("visibilitychange", ping);
    };
  }, [user]);

  return null;
}
