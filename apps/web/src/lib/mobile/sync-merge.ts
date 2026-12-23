import { z } from "zod";

import { isDate } from "@/lib/ramadan/dates";
import { countPages, mergeRanges, type PageRange } from "@/lib/ramadan/page-ranges";
import { PRAYERS } from "@/lib/ramadan/plan-types";
import {
  compactSyncPayload,
  mergeRemoteAndLocal,
  rowToPlan,
  type RamadanPlanRow,
} from "@/lib/ramadan/ramadan-sync";

/**
 * Pure Zod schemas and deterministic, idempotent merge functions for
 * /api/mobile/v1/me/{profile,activity,ramadan}.
 */

export const MAX_ACTIVITY_BATCH_SIZE = 100;
export const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000; // 5 minutes
export const MIN_ACTIVITY_DAY = "2024-01-01";
const DAY_MS = 86_400_000;

export function isValidActivityDay(day: string, nowMs = Date.now()): boolean {
  if (!isDate(day)) return false;
  const maxDay = new Date(nowMs + DAY_MS).toISOString().slice(0, 10);
  return day >= MIN_ACTIVITY_DAY && day <= maxDay;
}

export function clampClientTimestamp(iso: string, nowMs = Date.now()): { ms: number; iso: string } | null {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  const maxMs = nowMs + MAX_FUTURE_SKEW_MS;
  if (parsed > maxMs) {
    return { ms: maxMs, iso: new Date(maxMs).toISOString() };
  }
  return { ms: parsed, iso };
}

export const mobileProfileSchema = z.object({
  first_name: z.string().max(80).nullable().optional(),
  gender: z.enum(["male", "female", "other"]).nullable().optional(),
  country_code: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable()
    .optional(),
  app_language: z.string().max(16).nullable().optional(),
  goals: z.array(z.string().max(48)).max(10).optional(),
  arabic_level: z.string().max(32).nullable().optional(),
  daily_minutes: z.number().int().min(1).max(600).nullable().optional(),
  reading_style: z.string().max(32).nullable().optional(),
  onboarding_completed_at: z.string().datetime().nullable().optional(),
  details_prompted_at: z.string().datetime().nullable().optional(),
  translation_id: z
    .string()
    .regex(/^[a-z0-9_]{1,64}$/)
    .nullable()
    .optional(),
  show_word_by_word: z.boolean().nullable().optional(),
  show_transliteration: z.boolean().nullable().optional(),
  daily_reminder_at: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable()
    .optional(),
  verse_of_day_on: z.boolean().nullable().optional(),
  night_surahs_on: z.boolean().nullable().optional(),
  updated_at: z.string().datetime(),
});

export type MobileProfileInput = z.infer<typeof mobileProfileSchema>;

export interface ProfileSnapshotRow {
  id: string;
  first_name: string | null;
  full_name: string | null;
  gender: "male" | "female" | "other" | null;
  country_code: string | null;
  app_language: string | null;
  goals: string[];
  arabic_level: string | null;
  daily_minutes: number | null;
  reading_style: string | null;
  onboarding_completed_at: string | null;
  details_prompted_at: string | null;
  translation_id: string | null;
  show_word_by_word: boolean | null;
  show_transliteration: boolean | null;
  daily_reminder_at: string | null;
  verse_of_day_on: boolean | null;
  night_surahs_on: boolean | null;
  updated_at: string;
}

/**
 * Last-write-wins merge on `updated_at` per whole profile.
 * If timestamps are equal or the server is newer, the server row is kept
 * unchanged (idempotent on retries).
 */
export function mergeProfileSnapshot(
  server: ProfileSnapshotRow,
  incoming: MobileProfileInput,
  nowMs = Date.now(),
): { merged: ProfileSnapshotRow; changed: boolean } {
  const serverMs = Date.parse(server.updated_at);
  const clamped = clampClientTimestamp(incoming.updated_at, nowMs);

  if (!clamped || (Number.isFinite(serverMs) && clamped.ms <= serverMs)) {
    return { merged: server, changed: false };
  }

  const merged: ProfileSnapshotRow = {
    ...server,
    first_name: incoming.first_name !== undefined ? incoming.first_name : server.first_name,
    gender: incoming.gender !== undefined ? incoming.gender : server.gender,
    country_code: incoming.country_code !== undefined ? incoming.country_code : server.country_code,
    app_language: incoming.app_language !== undefined ? incoming.app_language : server.app_language,
    goals: incoming.goals !== undefined ? incoming.goals : server.goals,
    arabic_level: incoming.arabic_level !== undefined ? incoming.arabic_level : server.arabic_level,
    daily_minutes:
      incoming.daily_minutes !== undefined ? incoming.daily_minutes : server.daily_minutes,
    reading_style:
      incoming.reading_style !== undefined ? incoming.reading_style : server.reading_style,
    onboarding_completed_at:
      incoming.onboarding_completed_at !== undefined
        ? incoming.onboarding_completed_at
        : server.onboarding_completed_at,
    details_prompted_at:
      incoming.details_prompted_at !== undefined
        ? incoming.details_prompted_at
        : server.details_prompted_at,
    // An older app leaves these out: keep what a newer one saved.
    translation_id: incoming.translation_id !== undefined ? incoming.translation_id : server.translation_id,
    show_word_by_word: incoming.show_word_by_word !== undefined ? incoming.show_word_by_word : server.show_word_by_word,
    show_transliteration: incoming.show_transliteration !== undefined ? incoming.show_transliteration : server.show_transliteration,
    daily_reminder_at: incoming.daily_reminder_at !== undefined ? incoming.daily_reminder_at : server.daily_reminder_at,
    verse_of_day_on: incoming.verse_of_day_on !== undefined ? incoming.verse_of_day_on : server.verse_of_day_on,
    night_surahs_on: incoming.night_surahs_on !== undefined ? incoming.night_surahs_on : server.night_surahs_on,
    updated_at: clamped.iso,
  };

  return { merged, changed: true };
}

export const activityDaySchema = z.object({
  day: z.string().refine((day) => isValidActivityDay(day), "invalid or out-of-range YYYY-MM-DD date"),
  minutes: z.number().int().min(0).max(1440),
  ayat_read: z.number().int().min(0).max(10_000),
  practice_sessions: z.number().int().min(0).max(1000),
  updated_at: z.string().datetime().optional(),
});

export const mobileActivityBatchSchema = z.object({
  days: z.array(activityDaySchema).min(1).max(MAX_ACTIVITY_BATCH_SIZE),
});

export interface ActivityDayRow {
  day: string;
  minutes: number;
  ayat_read: number;
  practice_sessions: number;
  updated_at: string;
}

/**
 * Deterministic max-merge of activity days by `day`.
 * Sending the same batch twice yields the exact same result.
 */
export function mergeActivityDays(
  existing: readonly ActivityDayRow[],
  incoming: readonly z.infer<typeof activityDaySchema>[],
  nowIso: string,
): ActivityDayRow[] {
  const byDay = new Map<string, ActivityDayRow>();

  for (const row of existing) {
    byDay.set(row.day, { ...row });
  }

  const touchedDays = new Set<string>();
  for (const item of incoming) {
    touchedDays.add(item.day);
    const prev = byDay.get(item.day);
    if (!prev) {
      byDay.set(item.day, {
        day: item.day,
        minutes: item.minutes,
        ayat_read: item.ayat_read,
        practice_sessions: item.practice_sessions,
        updated_at: item.updated_at ?? nowIso,
      });
    } else {
      const nextMinutes = Math.max(prev.minutes, item.minutes);
      const nextAyat = Math.max(prev.ayat_read, item.ayat_read);
      const nextPractice = Math.max(prev.practice_sessions, item.practice_sessions);
      const changed =
        nextMinutes !== prev.minutes ||
        nextAyat !== prev.ayat_read ||
        nextPractice !== prev.practice_sessions;
      byDay.set(item.day, {
        day: item.day,
        minutes: nextMinutes,
        ayat_read: nextAyat,
        practice_sessions: nextPractice,
        updated_at: changed ? (item.updated_at ?? nowIso) : prev.updated_at,
      });
    }
  }

  return Array.from(touchedDays)
    .sort()
    .map((day) => byDay.get(day)!);
}

/** Ten khatms of 604 pages: page 5 of the second khatm is plan page 609. */
const MAX_PLAN_PAGE = 6040;
const LAST_AYAH_INDEX = 6235;

const pageRangeSchema = z
  .tuple([z.number().int().min(1).max(MAX_PLAN_PAGE), z.number().int().min(1).max(MAX_PLAN_PAGE)])
  .refine(([a, b]) => a <= b, "range start must be <= end");

/** [khatm, from, to]: ayah indexes 0..6235 read in that khatm. */
const ayahRangeSchema = z
  .tuple([
    z.number().int().min(1).max(10),
    z.number().int().min(0).max(LAST_AYAH_INDEX),
    z.number().int().min(0).max(LAST_AYAH_INDEX),
  ])
  .refine(([, from, to]) => from <= to, "range start must be <= end");

export type KhatmAyahRange = z.infer<typeof ayahRangeSchema>;

const planSessionSchema = z.object({
  prayer: z.enum(PRAYERS),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
  pages: z.number().int().min(1).max(604).nullable().optional(),
});

export const mobileRamadanPutSchema = z.object({
  plan_id: z.string().min(1).max(64),
  year: z.number().int().min(1440).max(1500),
  khatms: z.number().min(0.25).max(10),
  days: z.number().int().min(1).max(365),
  start_date: z.string().refine(isDate, "invalid YYYY-MM-DD date"),
  finish_day: z.number().int().min(1).max(365),
  unit: z.enum(["pages", "juz"]),
  mushaf_edition: z.literal("madani-604"),
  fixed_daily: z.number().int().min(1).max(604).nullable(),
  skipped_pages: z.number().int().min(0).max(6040),
  sessions: z.array(planSessionSchema).max(12),
  skip_dates: z.array(z.string().refine(isDate)).max(365),
  skip_weekdays: z.array(z.number().int().min(0).max(6)).max(7),
  completed_ranges: z.array(pageRangeSchema).max(604),
  /** Left out by clients that count whole pages only. */
  completed_ayahs: z.array(ayahRangeSchema).max(2000).optional(),
  plan_updated_at: z.string().datetime(),
});

export type MobileRamadanInput = z.infer<typeof mobileRamadanPutSchema>;

/** The database row, with the exact ayat only the apps write. */
export interface MobileRamadanRow extends RamadanPlanRow {
  completed_ayahs?: KhatmAyahRange[] | null;
}

/** Union per khatm, so an ayah logged on two devices counts once. */
export function mergeAyahRanges(ranges: readonly KhatmAyahRange[]): KhatmAyahRange[] {
  const byKhatm = new Map<number, PageRange[]>();
  for (const [khatm, from, to] of ranges) byKhatm.set(khatm, [...(byKhatm.get(khatm) ?? []), [from, to]]);
  return [...byKhatm]
    .sort(([a], [b]) => a - b)
    .flatMap(([khatm, list]) => mergeRanges(list).map(([from, to]): KhatmAyahRange => [khatm, from, to]));
}

/**
 * Merges an incoming mobile Ramadan plan with an optional existing server row
 * using the web's `ramadan-sync.ts` rules: newest `plan_updated_at` wins for
 * plan settings, and `completed_ranges` always merge by union.
 */
export function mergeRamadanRow(
  userId: string,
  existing: MobileRamadanRow | null,
  incoming: MobileRamadanInput,
  nowMs = Date.now(),
): MobileRamadanRow {
  const clampedUpdatedAt = clampClientTimestamp(incoming.plan_updated_at, nowMs)?.iso ?? new Date(nowMs).toISOString();
  const normalizedIncomingRanges: PageRange[] = mergeRanges(incoming.completed_ranges);
  const incomingRow: RamadanPlanRow = {
    user_id: userId,
    plan_id: incoming.plan_id,
    year: incoming.year,
    khatms: incoming.khatms,
    days: incoming.days,
    start_date: incoming.start_date,
    finish_day: incoming.finish_day,
    unit: incoming.unit,
    mushaf_edition: incoming.mushaf_edition,
    fixed_daily: incoming.fixed_daily,
    skipped_pages: incoming.skipped_pages,
    sessions: incoming.sessions,
    skip_dates: incoming.skip_dates,
    skip_weekdays: incoming.skip_weekdays,
    completed_ranges: normalizedIncomingRanges,
    pages_read: countPages(normalizedIncomingRanges),
    plan_updated_at: clampedUpdatedAt,
  };

  const ayahs = mergeAyahRanges([...(existing?.completed_ayahs ?? []), ...(incoming.completed_ayahs ?? [])]);
  // Null, not []: "no client has sent exact ayat" is different from "none read".
  const completed_ayahs = existing?.completed_ayahs || incoming.completed_ayahs ? ayahs : null;

  if (!existing) return { ...incomingRow, completed_ayahs };

  const incomingPlan = rowToPlan(incomingRow);
  const incomingEvents = normalizedIncomingRanges.map(([fromPage, toPage], index) => ({
    id: `mobile-${incomingPlan.id}-${index}`,
    planId: incomingPlan.id,
    fromPage,
    toPage,
    source: "reader" as const,
    at: incomingPlan.updatedAt,
  }));

  const merged = mergeRemoteAndLocal(incomingPlan, incomingEvents, existing);
  return { ...compactSyncPayload(userId, merged.plan, merged.events), completed_ayahs };
}
