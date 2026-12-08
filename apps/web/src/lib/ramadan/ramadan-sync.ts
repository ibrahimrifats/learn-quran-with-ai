import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { createLocalJsonStore } from "@/lib/storage/local-json-store";

import { isDate } from "./dates";
import { countPages, mergeRanges, type PageRange } from "./page-ranges";
import { ramadanPlanStore, readingEventStore } from "./plan-store";
import type { PlanSession, RamadanPlan, ReadingEvent } from "./plan-types";

/**
 * Compact, once-per-day Supabase sync for signed-in users' Ramadan plans.
 *
 * Design goals:
 *  - Zero N+1 queries: 1 row per user (`ramadan_plans`), storing only essential
 *    plan fields and merged `[fromPage, toPage]` ranges (no raw event history).
 *  - At most 1 push per local calendar day when idle, online, and data changed.
 *    If a user returns 10 days later with new reading history, it syncs once.
 *  - Cross-device restore (web, iOS, Android): 1 SELECT on first sign-in on a
 *    device; progress ranges merge by union so reading never double-counts.
 */

export interface RamadanPlanRow {
  user_id: string;
  plan_id: string;
  year: number;
  khatms: number;
  days: number;
  start_date: string;
  finish_day: number;
  unit: "pages" | "juz";
  mushaf_edition: "madani-604";
  fixed_daily: number | null;
  skipped_pages: number;
  sessions: PlanSession[];
  skip_dates: string[];
  skip_weekdays: number[];
  completed_ranges: PageRange[];
  pages_read: number;
  plan_updated_at: string;
}

export interface SyncState {
  lastSyncedDay: string | null;
  lastSyncedHash: string | null;
  hasPulled: boolean;
}

const EMPTY_SYNC: SyncState = { lastSyncedDay: null, lastSyncedHash: null, hasPulled: false };

const syncStateSchema = z.object({
  lastSyncedDay: z.string().refine(isDate).nullable().catch(null),
  lastSyncedHash: z.string().max(128).nullable().catch(null),
  hasPulled: z.boolean().catch(false),
});

export const ramadanSyncStore = createLocalJsonStore<SyncState>(
  "noor.ramadan.sync.v1",
  EMPTY_SYNC,
  (raw) => syncStateSchema.safeParse(raw).data ?? null,
);

/** Builds the minimal row payload (merged ranges, zero redundant fields). */
export function compactSyncPayload(
  userId: string,
  plan: RamadanPlan,
  events: readonly ReadingEvent[],
): RamadanPlanRow {
  const ranges = mergeRanges(
    events.filter((e) => e.planId === plan.id).map((e) => [e.fromPage, e.toPage] as const),
  );
  return {
    user_id: userId,
    plan_id: plan.id,
    year: plan.year,
    khatms: plan.khatms,
    days: plan.days,
    start_date: plan.startDate,
    finish_day: plan.finishDay,
    unit: plan.unit,
    mushaf_edition: plan.mushafEdition,
    fixed_daily: plan.fixedDaily,
    skipped_pages: plan.skippedPages,
    sessions: plan.sessions,
    skip_dates: plan.skipDates ?? [],
    skip_weekdays: plan.skipWeekdays ?? [],
    completed_ranges: ranges,
    pages_read: countPages(ranges),
    plan_updated_at: new Date(plan.updatedAt).toISOString(),
  };
}

/** Deterministic compact fingerprint of important plan fields + merged progress. */
export function planSyncHash(row: Omit<RamadanPlanRow, "user_id" | "plan_updated_at">): string {
  const raw = JSON.stringify([
    row.plan_id,
    row.year,
    row.khatms,
    row.days,
    row.start_date,
    row.finish_day,
    row.unit,
    row.fixed_daily,
    row.skipped_pages,
    row.sessions,
    row.skip_dates,
    row.skip_weekdays,
    row.completed_ranges,
  ]);
  // Fast non-cryptographic FNV-1a 32-bit hash for change detection.
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Decides whether a background push should run right now:
 *  - Must be online
 *  - Must have meaningful changes since last synced hash
 *  - At most once per local calendar day (so if the user visits 10 days later
 *    with new history, `lastSyncedDay !== today` and it syncs once).
 */
export function shouldPushSync(
  state: SyncState,
  todayLocalDate: string,
  currentHash: string,
  isOnline: boolean,
): boolean {
  if (!isOnline || !todayLocalDate) return false;
  if (state.lastSyncedHash === currentHash) return false;
  if (state.lastSyncedDay === todayLocalDate) return false;
  return true;
}

export function rowToPlan(row: RamadanPlanRow): RamadanPlan {
  const updatedAt = Date.parse(row.plan_updated_at) || Date.now();
  return {
    v: 1,
    id: row.plan_id,
    year: Number(row.year),
    khatms: Number(row.khatms),
    unit: row.unit === "juz" ? "juz" : "pages",
    mushafEdition: "madani-604",
    startDate: row.start_date,
    days: Number(row.days),
    sessions: Array.isArray(row.sessions) ? row.sessions : [],
    skipDates: Array.isArray(row.skip_dates) ? row.skip_dates : [],
    skipWeekdays: Array.isArray(row.skip_weekdays) ? row.skip_weekdays : [],
    finishDay: Number(row.finish_day),
    fixedDaily: row.fixed_daily === null ? null : Number(row.fixed_daily),
    skippedPages: Number(row.skipped_pages ?? 0),
    extraToday: null,
    createdAt: updatedAt,
    updatedAt,
  };
}

/**
 * Merges remote Supabase state with local device state on sign-in:
 * - Newest `updatedAt` wins for plan settings.
 * - Progress ranges always merge by union so cross-device reading never double-counts or loses pages.
 */
export function mergeRemoteAndLocal(
  localPlan: RamadanPlan | null,
  localEvents: readonly ReadingEvent[],
  remoteRow: RamadanPlanRow,
): { plan: RamadanPlan; events: ReadingEvent[] } {
  const remotePlan = rowToPlan(remoteRow);
  const remoteRanges = Array.isArray(remoteRow.completed_ranges) ? remoteRow.completed_ranges : [];

  if (!localPlan) {
    const restoredEvents: ReadingEvent[] = mergeRanges(remoteRanges).map(([fromPage, toPage], index) => ({
      id: `sync-${remotePlan.id}-${index}`,
      planId: remotePlan.id,
      fromPage,
      toPage,
      source: "previous",
      at: remotePlan.updatedAt,
    }));
    return { plan: remotePlan, events: restoredEvents };
  }

  const winningPlan = remotePlan.updatedAt > localPlan.updatedAt ? remotePlan : localPlan;
  const localRanges = localEvents
    .filter((e) => e.planId === localPlan.id)
    .map((e) => [e.fromPage, e.toPage] as const);
  const merged = mergeRanges([...localRanges, ...remoteRanges]);

  // Keep existing local events and add any missing remote ranges under the winning planId.
  const existing = localEvents.filter((e) => e.planId === winningPlan.id);
  const existingCount = countPages(existing.map((e) => [e.fromPage, e.toPage] as const));
  const mergedCount = countPages(merged);

  if (mergedCount <= existingCount) {
    return { plan: winningPlan, events: existing };
  }

  const unified: ReadingEvent[] = merged.map(([fromPage, toPage], index) => ({
    id: `sync-${winningPlan.id}-${index}`,
    planId: winningPlan.id,
    fromPage,
    toPage,
    source: "reader",
    at: Date.now(),
  }));
  return { plan: winningPlan, events: unified };
}

/**
 * Runs the background sync (1 SELECT on first login, at most 1 UPSERT per day).
 * Safe to call repeatedly: no-ops immediately when offline, already synced today,
 * or unchanged.
 */
export async function syncRamadanPlanWithSupabase(
  supabase: SupabaseClient,
  userId: string,
  todayLocalDate: string,
  isOnline: boolean,
): Promise<void> {
  if (!isOnline || !todayLocalDate) return;

  const state = ramadanSyncStore.read();

  // 1. Pull once on a new device / first sign-in to restore existing plan (1 single PK lookup).
  if (!state.hasPulled) {
    const { data, error } = await supabase
      .from("ramadan_plans")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle<RamadanPlanRow>();

    if (error) return; // Retry next idle visit.

    if (data) {
      const merged = mergeRemoteAndLocal(ramadanPlanStore.read(), readingEventStore.read(), data);
      ramadanPlanStore.write(merged.plan);
      readingEventStore.write(merged.events);
    }

    const updatedPlan = ramadanPlanStore.read();
    const afterPullHash = updatedPlan
      ? planSyncHash(compactSyncPayload(userId, updatedPlan, readingEventStore.read()))
      : null;

    ramadanSyncStore.write({
      hasPulled: true,
      lastSyncedDay: data ? todayLocalDate : state.lastSyncedDay,
      lastSyncedHash: data ? afterPullHash : state.lastSyncedHash,
    });
    if (data && !ramadanPlanStore.read()) return;
  }

  // 2. Push at most once per day when the local plan/progress changed (1 single UPSERT).
  const currentPlan = ramadanPlanStore.read();
  if (!currentPlan) return;

  const payload = compactSyncPayload(userId, currentPlan, readingEventStore.read());
  const hash = planSyncHash(payload);
  const freshState = ramadanSyncStore.read();
  if (!shouldPushSync(freshState, todayLocalDate, hash, isOnline)) return;

  const { error } = await supabase
    .from("ramadan_plans")
    .upsert({ ...payload, synced_at: new Date().toISOString() }, { onConflict: "user_id" });

  if (!error) {
    ramadanSyncStore.write({ hasPulled: true, lastSyncedDay: todayLocalDate, lastSyncedHash: hash });
  }
}

export async function deleteRemoteRamadanPlan(supabase: SupabaseClient, userId: string): Promise<void> {
  await supabase.from("ramadan_plans").delete().eq("user_id", userId);
  ramadanSyncStore.write(EMPTY_SYNC);
}
