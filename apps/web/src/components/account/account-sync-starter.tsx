"use client";

import { useEffect } from "react";

import { useAuthUser } from "@/components/auth/use-auth-user";
import { clientServices } from "@/data/client-services";
import { accountPushStore } from "@/lib/account/account-sync-store";
import { activePendingInvite, pendingInviteStore } from "@/lib/account/invite-code";
import { buildSyncDays, mergeRemoteIntoLog, shouldPush, syncFingerprint } from "@/lib/account/reading-sync";
import { activityStore } from "@/lib/activity/activity-store";
import { toLocalDay } from "@/lib/feedback/engagement";

/** Pulled once per account per page load; module scope so remounts don't pull again. */
const pulledFor = new Set<string>();
const TICK_MS = 60_000;

/**
 * Background sync for signed-in readers (nothing runs for guests):
 *  1. claims the invite this browser arrived with, once;
 *  2. restores the account's dashboard into this device (once per page load);
 *  3. pushes today and the 2 days before it, at most every 5 minutes while
 *     something changed, and again when the page is hidden.
 *
 * Best effort: a failure is retried on the next tick and never disturbs
 * reading. Retries are safe because the server merges state, never deltas.
 */
export function AccountSyncStarter() {
  const user = useAuthUser();

  useEffect(() => {
    if (!user) return;
    const userId = user.id;
    let cancelled = false;
    let busy = false;

    const push = async (leaving: boolean) => {
      if (busy || cancelled || !navigator.onLine) return;
      const log = activityStore.read();
      const days = buildSyncDays(log, toLocalDay(new Date()));
      const fingerprint = syncFingerprint(days, log.goalMin);
      if (!shouldPush(accountPushStore.read(), userId, fingerprint, Date.now(), leaving)) return;

      busy = true;
      try {
        const result = await clientServices.account.syncReading(days, log.goalMin);
        if (result.status === "ok") accountPushStore.write({ userId, lastPushAt: Date.now(), lastFingerprint: fingerprint });
      } catch {
        // Offline or server busy: the next tick sends the same state again.
      } finally {
        busy = false;
      }
    };

    const claimInvite = async () => {
      const code = activePendingInvite(pendingInviteStore.read(), Date.now());
      if (!code) return;
      // Any answer is final (claimed, already, too late…); only a network error keeps the code for later.
      await clientServices.invites.claim(code, "web");
      pendingInviteStore.write(null);
    };

    const restore = async () => {
      if (pulledFor.has(userId)) return;
      const remote = await clientServices.account.dashboard();
      const log = activityStore.read();
      const merged = mergeRemoteIntoLog(log, remote, toLocalDay(new Date()));
      if (merged !== log) activityStore.write(merged);
      pulledFor.add(userId);
    };

    const start = async () => {
      if (cancelled || !navigator.onLine) return;
      await claimInvite().catch(() => undefined);
      await restore().catch(() => undefined);
      await push(false);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") void push(true);
    };

    const startTimer = window.setTimeout(() => void start(), 2_000);
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible") void push(false);
    }, TICK_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", start);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", start);
    };
  }, [user]);

  return null;
}
