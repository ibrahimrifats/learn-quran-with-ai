import { DAILY_GOALS, KEEP_DAYS, type ActivityLog, type DayActivity } from "@/lib/activity/activity-log";
import { shiftDay } from "@/lib/activity/activity-stats";
import { daysBetween } from "@/lib/feedback/engagement";
import type { ReadingDayState, RemoteDashboard } from "@/types/account";

import { ayahRefIndex } from "./ayah-index";

/**
 * Pure rules for syncing My dashboard with the account (signed-in readers
 * only). The device log stays the source while offline; the server merges by
 * maximum and set union, so sending the same state twice is harmless.
 */

/** The server accepts today and the 2 days before it (design §4): older days are never sent. */
export const SYNC_DAYS_BACK = 2;
/** At most one push per 5 minutes while reading; leaving the page may push sooner. */
export const PUSH_INTERVAL_MS = 5 * 60_000;
export const MIN_PUSH_GAP_MS = 30_000;

/** Today and the 2 days before it, as the device knows them. Ayah ids only for the day the log still holds them. */
export function buildSyncDays(log: ActivityLog, today: string): ReadingDayState[] {
  const days: ReadingDayState[] = [];

  for (let back = SYNC_DAYS_BACK; back >= 0; back--) {
    const day = shiftDay(today, -back);
    const entry = log.days[day];
    if (!entry) continue;

    const state: ReadingDayState = {
      day,
      readSec: Math.round(entry.readSec),
      practiceSec: Math.round(entry.practiceSec),
      ayatCount: entry.ayat,
    };
    if (log.ayatDay === day && log.ayatSeen.length > 0) {
      state.ayah = [...new Set(log.ayatSeen.map(ayahRefIndex).filter((index): index is number => index !== null))];
    }
    days.push(state);
  }
  return days;
}

/** Cheap fingerprint (FNV-1a) so an unchanged log is never pushed again. */
export function syncFingerprint(days: readonly ReadingDayState[], goalMin: number): string {
  const raw = JSON.stringify([goalMin, days]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export interface PushState {
  userId: string | null;
  lastPushAt: number;
  lastFingerprint: string | null;
}

export const EMPTY_PUSH_STATE: PushState = { userId: null, lastPushAt: 0, lastFingerprint: null };

/** Push when something changed and enough time passed; `leaving` (page hidden) shortens the wait. */
export function shouldPush(state: PushState, userId: string, fingerprint: string, now: number, leaving: boolean): boolean {
  if (state.userId !== userId) return true;
  if (state.lastFingerprint === fingerprint) return false;
  const gap = now - state.lastPushAt;
  return gap >= (leaving ? MIN_PUSH_GAP_MS : PUSH_INTERVAL_MS);
}

const maxDay = (local: DayActivity | undefined, remote: { readSec: number; practiceSec: number; ayat: number }): DayActivity => ({
  readSec: Math.max(local?.readSec ?? 0, remote.readSec),
  practiceSec: Math.max(local?.practiceSec ?? 0, remote.practiceSec),
  ayat: Math.max(local?.ayat ?? 0, remote.ayat),
});

const sameDay = (a: DayActivity | undefined, b: DayActivity) =>
  a !== undefined && a.readSec === b.readSec && a.practiceSec === b.practiceSec && a.ayat === b.ayat;

/**
 * Restores the account's history into this device's log: each day takes the
 * larger value, so a new device gets the streak and nothing local shrinks.
 * Returns the same object when nothing changes (no storage write).
 */
export function mergeRemoteIntoLog(log: ActivityLog, remote: RemoteDashboard, today: string): ActivityLog {
  let days = log.days;

  for (const remoteDay of remote.days) {
    const age = daysBetween(remoteDay.day, today);
    if (age < 0 || age >= KEEP_DAYS) continue;
    const merged = maxDay(days[remoteDay.day], remoteDay);
    if (sameDay(days[remoteDay.day], merged)) continue;
    if (days === log.days) days = { ...log.days };
    days[remoteDay.day] = merged;
  }

  const remoteTotal = remote.totals.readSec + remote.totals.practiceSec;
  const totalSec = Math.max(log.totalSec, remoteTotal);
  const isNewDevice = log.totalSec === 0 && Object.keys(log.days).length === 0;
  const goalMin =
    isNewDevice && (DAILY_GOALS as readonly number[]).includes(remote.goalMin) ? remote.goalMin : log.goalMin;

  if (days === log.days && totalSec === log.totalSec && goalMin === log.goalMin) return log;
  return { ...log, days, totalSec, goalMin };
}
