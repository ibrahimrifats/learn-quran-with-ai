/**
 * TEMPORARY (December 2026): remove this file, its test and
 * components/pwa/force-refresh-prompt.tsx after EXPIRES_ON.
 *
 * Readers who first used Noor up to CUTOFF_DAY can be stuck on code cached
 * before the update system worked well. They get one popup that clears the
 * old page and asset caches and reloads. Pure functions: the browser reading
 * lives in the prompt component, so the rule is testable without one.
 */

import { toLocalDay } from "@/lib/feedback/engagement";

/** Last local day whose first-time readers are asked to refresh. */
export const CUTOFF_DAY = "2026-12-08";
/** From this local day on, nobody is asked (the code is then deleted). */
export const EXPIRES_ON = "2026-12-17";
/** Set before the reload, so a refresh that fails can never loop. */
export const FORCE_REFRESH_DONE_KEY = "noor-force-refresh-2026-12";

/** Days are "YYYY-MM-DD", so string order is date order. */
export function earliestDay(days: readonly (string | null | undefined)[]): string | null {
  let earliest: string | null = null;
  for (const day of days) {
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && (earliest === null || day < earliest)) earliest = day;
  }
  return earliest;
}

export function dayOfTimestamp(ms: number | null | undefined): string | null {
  return typeof ms === "number" && Number.isFinite(ms) && ms > 0 ? toLocalDay(new Date(ms)) : null;
}

interface ForceRefreshInput {
  /** Earliest day this device has any trace of Noor; null for a new reader. */
  firstSeenDay: string | null;
  today: string;
  isDone: boolean;
  isOnline: boolean;
}

export function shouldForceRefresh({ firstSeenDay, today, isDone, isOnline }: ForceRefreshInput): boolean {
  if (isDone || !isOnline || today >= EXPIRES_ON) return false;
  return firstSeenDay !== null && firstSeenDay <= CUTOFF_DAY;
}

/** Every cache except the code-independent data and settings, which an update never needs to re-download. */
export function cachesToClear(names: readonly string[], keep: readonly string[]): string[] {
  return names.filter((name) => !keep.includes(name));
}
