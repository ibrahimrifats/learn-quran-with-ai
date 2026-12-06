import { daysBetween } from "@/lib/feedback/engagement";
import { isReaderMode, type ReaderMode } from "@/lib/reader/reader-types";

/**
 * The reader's activity, kept in this browser only (see activity-store.ts).
 * Everything here is a pure function of (log, input), so it is easy to test
 * and never touches storage or the clock itself.
 *
 * Days are local calendar days ("YYYY-MM-DD"), so a streak follows the
 * reader's own midnight, not UTC.
 */

/** Which reader tab the time was spent in. */
export type ActivityKind = ReaderMode;

export interface DayActivity {
  /** Seconds of active reading (Read tab). */
  readSec: number;
  /** Seconds of active practice (Read with AI, Memorize). */
  practiceSec: number;
  /** Distinct ayat seen that day. */
  ayat: number;
}

export interface RecentEntry {
  surah: number;
  kind: ActivityKind;
  sec: number;
  day: string;
  /** Last time this entry grew (ms since epoch). */
  at: number;
}

export interface ActivityLog {
  v: 1;
  goalMin: number;
  /** Lifetime seconds; kept apart because old days are pruned. */
  totalSec: number;
  days: Record<string, DayActivity>;
  /** The ayat seen on `ayatDay` ("2:255"), so each counts once a day. Older days keep counts only. */
  ayatDay: string | null;
  ayatSeen: string[];
  /** Newest first. */
  recent: RecentEntry[];
}

export const DAILY_GOALS = [5, 10, 15, 30] as const;
export const DEFAULT_GOAL_MIN = 10;
/** 53 weeks: enough for a year-long calendar, and the log stays a few KB. */
export const KEEP_DAYS = 371;
export const MAX_RECENT = 10;
/** Time on the same surah and tab within this gap joins the latest entry instead of adding a row. */
export const MERGE_GAP_MS = 30 * 60_000;

export const EMPTY_ACTIVITY: ActivityLog = {
  v: 1,
  goalMin: DEFAULT_GOAL_MIN,
  totalSec: 0,
  days: {},
  ayatDay: null,
  ayatSeen: [],
  recent: [],
};

const EMPTY_DAY: DayActivity = { readSec: 0, practiceSec: 0, ayat: 0 };

/** Drops days older than KEEP_DAYS. Runs only when a new day is added, so a tick stays O(1). */
function withDay(days: Record<string, DayActivity>, day: string, value: DayActivity) {
  if (day in days) return { ...days, [day]: value };

  const kept: Record<string, DayActivity> = { [day]: value };
  for (const [key, entry] of Object.entries(days)) {
    if (daysBetween(key, day) < KEEP_DAYS) kept[key] = entry;
  }
  return kept;
}

function addRecent(recent: RecentEntry[], entry: RecentEntry): RecentEntry[] {
  const [latest, ...older] = recent;
  const continues =
    latest !== undefined &&
    latest.surah === entry.surah &&
    latest.kind === entry.kind &&
    latest.day === entry.day &&
    entry.at - latest.at <= MERGE_GAP_MS;

  if (continues) return [{ ...latest, sec: latest.sec + entry.sec, at: entry.at }, ...older];
  return [entry, ...recent].slice(0, MAX_RECENT);
}

export interface TimeInput {
  day: string;
  surah: number;
  kind: ActivityKind;
  sec: number;
  at: number;
}

export function addTime(log: ActivityLog, { day, surah, kind, sec, at }: TimeInput): ActivityLog {
  if (sec <= 0) return log;
  const current = log.days[day] ?? EMPTY_DAY;
  const next =
    kind === "read" ? { ...current, readSec: current.readSec + sec } : { ...current, practiceSec: current.practiceSec + sec };

  return {
    ...log,
    totalSec: log.totalSec + sec,
    days: withDay(log.days, day, next),
    recent: addRecent(log.recent, { surah, kind, sec, day, at }),
  };
}

/** Counts each ayah once per day. Returns the same object when nothing is new, so no write is needed. */
export function addAyat(log: ActivityLog, day: string, surah: number, ayat: number[]): ActivityLog {
  const seen = log.ayatDay === day ? log.ayatSeen : [];
  const known = new Set(seen);
  const fresh = [...new Set(ayat.map((ayah) => `${surah}:${ayah}`))].filter((ref) => !known.has(ref));
  if (fresh.length === 0) return log;

  const current = log.days[day] ?? EMPTY_DAY;
  return {
    ...log,
    days: withDay(log.days, day, { ...current, ayat: current.ayat + fresh.length }),
    ayatDay: day,
    ayatSeen: [...seen, ...fresh],
  };
}

export function setGoal(log: ActivityLog, goalMin: number): ActivityLog {
  if (!(DAILY_GOALS as readonly number[]).includes(goalMin)) return log;
  return { ...log, goalMin };
}

/** Wipes the history; the daily goal is a setting, so it stays. */
export function clearHistory(log: ActivityLog): ActivityLog {
  return { ...EMPTY_ACTIVITY, goalMin: log.goalMin };
}

// --- validation of what was read from storage ---

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value: unknown): DayActivity | null {
  if (typeof value !== "object" || value === null) return null;
  const day = value as Partial<DayActivity>;
  if (!isCount(day.readSec) || !isCount(day.practiceSec) || !isCount(day.ayat)) return null;
  return { readSec: day.readSec, practiceSec: day.practiceSec, ayat: day.ayat };
}

function parseRecent(value: unknown): RecentEntry | null {
  if (typeof value !== "object" || value === null) return null;
  const entry = value as Partial<RecentEntry>;
  if (!Number.isInteger(entry.surah) || !isReaderMode(entry.kind) || !isCount(entry.sec) || !isCount(entry.at)) return null;
  if (typeof entry.day !== "string" || !DAY_PATTERN.test(entry.day)) return null;
  return { surah: entry.surah as number, kind: entry.kind, sec: entry.sec, day: entry.day, at: entry.at };
}

/** Keeps every valid part of a stored log and drops the rest; null when it isn't a log at all. */
export function parseActivity(raw: unknown): ActivityLog | null {
  if (typeof raw !== "object" || raw === null) return null;
  const data = raw as Record<string, unknown>;
  if (data.v !== 1 || typeof data.days !== "object" || data.days === null) return null;

  const days: Record<string, DayActivity> = {};
  for (const [key, value] of Object.entries(data.days)) {
    const day = DAY_PATTERN.test(key) ? parseDay(value) : null;
    if (day) days[key] = day;
  }

  const recent = Array.isArray(data.recent)
    ? data.recent.map(parseRecent).filter((entry): entry is RecentEntry => entry !== null).slice(0, MAX_RECENT)
    : [];
  const ayatDay = typeof data.ayatDay === "string" && DAY_PATTERN.test(data.ayatDay) ? data.ayatDay : null;
  const ayatSeen =
    ayatDay && Array.isArray(data.ayatSeen) ? data.ayatSeen.filter((ref): ref is string => typeof ref === "string") : [];

  return {
    v: 1,
    goalMin: (DAILY_GOALS as readonly unknown[]).includes(data.goalMin) ? (data.goalMin as number) : DEFAULT_GOAL_MIN,
    totalSec: isCount(data.totalSec) ? data.totalSec : 0,
    days,
    ayatDay,
    ayatSeen,
    recent,
  };
}
