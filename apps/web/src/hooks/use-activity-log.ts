"use client";

import { useSyncExternalStore } from "react";

import type { ActivityLog } from "@/lib/activity/activity-log";
import { activityStore } from "@/lib/activity/activity-store";

/**
 * The reader's activity log from this device. `null` on the server and
 * during hydration: the dashboard depends on today's date and on
 * localStorage, so it renders only in the browser (no hydration mismatch).
 */
export function useActivityLog(): ActivityLog | null {
  return useSyncExternalStore(activityStore.subscribe, activityStore.read, () => null);
}
