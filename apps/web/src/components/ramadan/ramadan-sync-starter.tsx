"use client";

import { useEffect } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { localDate } from "@/lib/ramadan/dates";
import { syncRamadanPlanWithSupabase } from "@/lib/ramadan/ramadan-sync";
import { loadBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Silently syncs a signed-in user's Ramadan plan once per day when the browser
 * is idle and online (zero impact on signed-out visitors; never loads Supabase
 * until signed in). Restores the plan on first login on a new device.
 */
export function RamadanSyncStarter() {
  const user = useAuthUser();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;

    const run = () => {
      if (cancelled || !navigator.onLine) return;
      void loadBrowserSupabase()
        .then((supabase) => {
          if (cancelled || !supabase) return;
          return syncRamadanPlanWithSupabase(supabase, user.id, localDate(Date.now()), navigator.onLine);
        })
        .catch(() => {
          // Best-effort background sync: never disturb reading.
        });
    };

    const scheduleIdle = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleHandle = window.requestIdleCallback(run, { timeout: 10_000 });
      } else {
        timeoutHandle = window.setTimeout(run, 3000);
      }
    };

    scheduleIdle();
    window.addEventListener("online", scheduleIdle);
    return () => {
      cancelled = true;
      window.removeEventListener("online", scheduleIdle);
      if (idleHandle !== undefined && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, [user]);

  return null;
}
