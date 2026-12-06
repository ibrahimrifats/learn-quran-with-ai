import { daysBetween } from "@/lib/feedback/engagement";

import type { ActivityLog, DayActivity } from "./activity-log";

/**
 * Numbers for the dashboard, derived from the log. All pure; `today` is a
 * local "YYYY-MM-DD" passed in, so tests control the date.
 * Cost: O(days) with days ≤ KEEP_DAYS (371), so a few microseconds.
 */

/** A day counts for the streak with at least one minute of reading or practice. */
export const ACTIVE_DAY_SEC = 60;

const DAY_MS = 86_400_000;

/** The day `delta` days from `day`. Done in UTC, so DST changes never skip or repeat a day. */
export function shiftDay(day: string, delta: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + delta * DAY_MS).toISOString().slice(0, 10);
}

export function daySeconds(day: DayActivity | undefined): number {
  return day ? day.readSec + day.practiceSec : 0;
}

const isActive = (day: DayActivity | undefined) => daySeconds(day) >= ACTIVE_DAY_SEC;

/**
 * Days in a row up to today. A streak isn't broken until today ends: if the
 * reader hasn't read yet today, it counts back from yesterday.
 */
export function currentStreak(log: ActivityLog, today: string): number {
  const start = isActive(log.days[today]) ? today : shiftDay(today, -1);
  let count = 0;
  while (isActive(log.days[shiftDay(start, -count)])) count++;
  return count;
}

export function longestStreak(log: ActivityLog): number {
  const active = Object.keys(log.days)
    .filter((day) => isActive(log.days[day]))
    .sort();

  let best = 0;
  let run = 0;
  active.forEach((day, index) => {
    run = index > 0 && daysBetween(active[index - 1]!, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export interface DayTotal {
  day: string;
  sec: number;
}

/** The last `count` days ending today, oldest first, with zero for days without activity. */
export function lastDays(log: ActivityLog, today: string, count: number): DayTotal[] {
  return Array.from({ length: count }, (_, index) => {
    const day = shiftDay(today, index - count + 1);
    return { day, sec: daySeconds(log.days[day]) };
  });
}

/** Seconds from the 1st of today's month up to today. */
export function monthSeconds(log: ActivityLog, today: string): number {
  const month = today.slice(0, 7);
  return Object.entries(log.days).reduce((sum, [day, entry]) => (day.startsWith(month) ? sum + daySeconds(entry) : sum), 0);
}

/** Calendar shade 0–4: none, under half the goal, under the goal, goal reached, twice the goal. */
export function activityLevel(sec: number, goalMin: number): 0 | 1 | 2 | 3 | 4 {
  if (sec < ACTIVE_DAY_SEC) return 0;
  const goalSec = goalMin * 60;
  if (sec < goalSec / 2) return 1;
  if (sec < goalSec) return 2;
  if (sec < goalSec * 2) return 3;
  return 4;
}
