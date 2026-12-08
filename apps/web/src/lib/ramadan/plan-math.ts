import type { ActivityLog } from "@/lib/activity/activity-log";
import type { MushafPagesFile } from "@/types/mushaf";

import { addDays, daysBetween, startOfLocalDay } from "./dates";
import { countPages, firstUnreadPage, type PageRange } from "./page-ranges";
import type { PlanDay, RamadanPlan, ReadingEvent } from "./plan-types";

/** With no reading history, 2 minutes a page, shown as an estimate (spec). */
export const SECONDS_PER_PAGE_ESTIMATE = 120;
/** A day's end moves to a juz or hizb end when one is this close (spec). */
const SNAP_PAGES = 2;
/** How far past Ramadan a slower pace is projected, at most. */
const MAX_PROJECTED_DAYS = 400;

export const totalPlanPages = (plan: RamadanPlan, pageCount: number) =>
  Math.max(0, Math.round(plan.khatms * pageCount) - plan.skippedPages);

/** Plan page → page of the mushaf (plan page 609 of a 604-page mushaf is page 5). */
export const mushafPage = (planPage: number, pageCount: number) => ((planPage - 1) % pageCount) + 1;

export function juzOfPage(page: number, mushaf: MushafPagesFile) {
  let juz = 1;
  mushaf.juzStartPages.forEach((start, index) => {
    if (start <= page) juz = index + 1;
  });
  return juz;
}

/** Ramadan day for a date: 1 on the first day; ≤ 0 before Ramadan; > days after it. */
export const ramadanDay = (plan: RamadanPlan, date: string) => daysBetween(plan.startDate, date) + 1;

/** Local weekday (0 = Sunday … 6 = Saturday) for "YYYY-MM-DD". */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** Whether `date` is marked as a rest/skip day in the plan. */
export function isSkippedDay(plan: RamadanPlan, date: string): boolean {
  if (plan.skipDates?.includes(date)) return true;
  if (plan.skipWeekdays?.length && plan.skipWeekdays.includes(weekdayOf(date))) return true;
  return false;
}

/** Number of non-skipped reading days from `fromDay` through `plan.finishDay` (at least 1). */
export function readingDaysLeft(plan: RamadanPlan, fromDay: number): number {
  if (!plan.skipDates?.length && !plan.skipWeekdays?.length) {
    return Math.max(1, plan.finishDay - fromDay + 1);
  }
  let count = 0;
  for (let d = fromDay; d <= plan.finishDay; d++) {
    if (!isSkippedDay(plan, addDays(plan.startDate, d - 1))) count += 1;
  }
  return Math.max(1, count);
}

/**
 * The day's target: what is left, spread over the remaining reading days
 * (recalculated every morning, so a missed day quietly raises later days a
 * little), or a fixed pace the reader chose. Rest days have target 0.
 */
export function dailyTarget(plan: RamadanPlan, pagesLeft: number, day: number, date: string) {
  if (pagesLeft <= 0 || isSkippedDay(plan, date)) return 0;
  const daysLeft = readingDaysLeft(plan, day);
  const base = plan.fixedDaily ?? Math.ceil(pagesLeft / daysLeft);
  const extra = plan.extraToday?.date === date ? plan.extraToday.pages : 0;
  return Math.min(pagesLeft, base + extra);
}

/** Plan pages that end a hizb (and so also every juz), in every khatm. */
function hizbEnds(mushaf: MushafPagesFile, total: number) {
  const ends = new Set<number>();
  const perKhatm = [...mushaf.hizbStartPages.slice(1).map((start) => start - 1), mushaf.pageCount];
  for (let offset = 0; offset < total; offset += mushaf.pageCount) for (const end of perKhatm) ends.add(offset + end);
  return ends;
}

/** Moves `end` to the nearest hizb end within 2 pages, so days stop at natural places ("Day 22 · Juz 13–14"). */
export function snapEnd(end: number, from: number, total: number, ends: Set<number>) {
  for (let distance = 0; distance <= SNAP_PAGES; distance++) {
    for (const candidate of [end + distance, end - distance]) {
      if (candidate >= from && candidate <= total && ends.has(candidate)) return candidate;
    }
  }
  return Math.min(end, total);
}

const rangesBefore = (events: ReadingEvent[], ms: number): PageRange[] =>
  events.filter((event) => event.at < ms).map((event) => [event.fromPage, event.toPage]);

export interface PlanSnapshot {
  total: number;
  read: number;
  days: PlanDay[];
  today: PlanDay | null;
  /** Date the plan finishes at the current pace (may be after Ramadan). */
  finishDate: string | null;
}

/**
 * The whole month: past days from what was read, today, and future days
 * projected at the current pace. Pure: the same plan, events and date always
 * give the same schedule.
 */
export function planSnapshot(plan: RamadanPlan, events: ReadingEvent[], mushaf: MushafPagesFile, todayDate: string): PlanSnapshot {
  const total = totalPlanPages(plan, mushaf.pageCount);
  const ends = hizbEnds(mushaf, total);
  const allRanges: PageRange[] = events.map((event) => [event.fromPage, event.toPage]);
  const read = Math.min(total, countPages(allRanges));
  const todayIndex = ramadanDay(plan, todayDate);

  const days: PlanDay[] = [];
  let cursor = 1;
  let projectedLeft = 0;
  let finishDate: string | null = read >= total ? todayDate : null;

  const lastPastDay = Math.min(plan.days, todayIndex);
  const startFutureDay = Math.max(1, todayIndex + 1);

  for (let day = 1; day <= lastPastDay; day++) {
    const date = addDays(plan.startDate, day - 1);
    const isToday = day === todayIndex;
    const isRest = isSkippedDay(plan, date);
    const startMs = startOfLocalDay(date);
    const before = rangesBefore(events, startMs);
    const readBefore = Math.min(total, countPages(before));
    const readAfter = isToday ? read : Math.min(total, countPages(rangesBefore(events, startOfLocalDay(addDays(date, 1)))));
    const target = dailyTarget(plan, total - readBefore, day, date);
    const from = firstUnreadPage(before, total);
    const to = target > 0 ? snapEnd(from + target - 1, from, total, ends) : from - 1;
    const dayTarget = to >= from ? to - from + 1 : 0;
    const dayRead = readAfter - readBefore;
    const status = isRest
      ? "rest"
      : dayTarget === 0 || dayRead >= dayTarget
        ? "done"
        : isToday
          ? "today"
          : dayRead > 0
            ? "partial"
            : "missed";
    days.push({ day, date, fromPage: from, toPage: to, target: dayTarget, read: dayRead, status });
    if (isToday) {
      // Tomorrow's projection assumes today's pages get read (union, so out-of-order reading isn't lost).
      const afterToday = dayTarget > 0 ? Math.min(total, countPages([...allRanges, [from, to]])) : read;
      cursor = Math.max(firstUnreadPage(allRanges, total), to + 1);
      projectedLeft = total - afterToday;
      if (projectedLeft <= 0 && !finishDate) finishDate = date;
    }
  }

  // Before Ramadan starts, or after the month has ended: project from current progress.
  if (todayIndex < 1 || todayIndex > plan.days) {
    cursor = firstUnreadPage(allRanges, total);
    projectedLeft = total - read;
  }

  const maxFutureDay = Math.max(plan.days, startFutureDay) + MAX_PROJECTED_DAYS;
  for (let day = startFutureDay; day <= maxFutureDay; day++) {
    const date = addDays(plan.startDate, day - 1);
    const isRest = isSkippedDay(plan, date);
    if (projectedLeft <= 0) {
      if (day > plan.days) break;
      days.push({ day, date, fromPage: cursor, toPage: cursor - 1, target: 0, read: 0, status: isRest ? "rest" : "done" });
      continue;
    }
    if (isRest) {
      if (day <= plan.days) days.push({ day, date, fromPage: cursor, toPage: cursor - 1, target: 0, read: 0, status: "rest" });
      continue;
    }
    const target = dailyTarget(plan, projectedLeft, day, date);
    const to = snapEnd(cursor + target - 1, cursor, total, ends);
    const dayTarget = to >= cursor ? to - cursor + 1 : 0;
    if (day <= plan.days) days.push({ day, date, fromPage: cursor, toPage: to, target: dayTarget, read: 0, status: "upcoming" });
    projectedLeft -= dayTarget;
    cursor = to + 1;
    if (projectedLeft <= 0 && !finishDate) finishDate = date;
  }

  return { total, read, days, today: days.find((entry) => entry.day === todayIndex) ?? null, finishDate };
}

/**
 * Today's target split over the chosen prayers: whole pages, the remainder
 * on the first session, always adding up to the target (spec).
 */
export function splitSessions(target: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(target / count);
  return Array.from({ length: count }, (_, index) => base + (index === 0 ? target - base * count : 0));
}

/**
 * Resolves per-session pages so they ALWAYS sum to `target`: uses the reader's
 * custom weights when set, scaled proportionally if the daily target changed,
 * otherwise falls back to `splitSessions`.
 */
export function resolveSessionPages(target: number, sessions: readonly { pages?: number | null }[]): number[] {
  if (sessions.length === 0) return [];
  if (target <= 0) return sessions.map(() => 0);
  const hasCustom = sessions.some((session) => typeof session.pages === "number" && Number.isFinite(session.pages));
  if (!hasCustom) return splitSessions(target, sessions.length);

  const weights = sessions.map((session) => Math.max(0, Math.round(session.pages ?? 0)));
  const sum = weights.reduce((total, value) => total + value, 0);
  if (sum === 0) return splitSessions(target, sessions.length);
  if (sum === target) return weights;

  // Scale proportionally and give any rounding remainder to the first session.
  const scaled = weights.map((value) => Math.floor((value * target) / sum));
  const remainder = target - scaled.reduce((total, value) => total + value, 0);
  scaled[0] += remainder;
  return scaled;
}

/**
 * Changes one session's page count and rebalances the other sessions so the
 * total stays equal to `target` and no session drops below 0.
 */
export function adjustSessionPages(current: readonly number[], index: number, nextValue: number, target: number): number[] {
  if (current.length === 0) return [];
  if (current.length === 1) return [Math.max(0, target)];

  const result = [...current];
  const clamped = Math.min(Math.max(0, target), Math.max(0, Math.round(nextValue)));
  let delta = clamped - result[index];
  if (delta === 0) return result;
  result[index] = clamped;

  // Distribute -delta across the other sessions in order, wrapping around.
  const others = Array.from({ length: current.length - 1 }, (_, step) => (index + 1 + step) % current.length);
  while (delta !== 0) {
    let moved = false;
    for (const other of others) {
      if (delta === 0) break;
      if (delta > 0 && result[other] > 0) {
        result[other] -= 1;
        delta -= 1;
        moved = true;
      } else if (delta < 0) {
        result[other] += 1;
        delta += 1;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return result;
}

const TOTAL_QURAN_AYAT = 6236;
const MIN_PACE_DAYS = 3;
const MIN_DAY_READ_SEC = 60;
const MIN_DAY_AYAT = 5;
const MIN_SEC_PER_PAGE = 20;
const MAX_SEC_PER_PAGE = 600;

/**
 * Estimates seconds per page from the reader's own activity log (median across
 * qualifying reading days). Falls back to 2 min/page (estimate) when there is
 * not enough reading history yet (spec).
 */
export function secondsPerPageFromActivity(
  log: ActivityLog,
  pageCount = 604,
  totalAyat = TOTAL_QURAN_AYAT,
): { secondsPerPage: number; isEstimate: boolean } {
  const ayatPerPage = totalAyat / pageCount;
  const samples: number[] = [];
  for (const day of Object.values(log.days)) {
    if (day.readSec < MIN_DAY_READ_SEC || day.ayat < MIN_DAY_AYAT) continue;
    const pages = day.ayat / ayatPerPage;
    const secPerPage = Math.min(MAX_SEC_PER_PAGE, Math.max(MIN_SEC_PER_PAGE, day.readSec / pages));
    samples.push(secPerPage);
  }
  if (samples.length < MIN_PACE_DAYS) {
    return { secondsPerPage: SECONDS_PER_PAGE_ESTIMATE, isEstimate: true };
  }
  samples.sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  const median = samples.length % 2 === 1 ? samples[mid] : (samples[mid - 1] + samples[mid]) / 2;
  return { secondsPerPage: Math.round(median), isEstimate: false };
}

export const estimatedMinutes = (pages: number, secondsPerPage = SECONDS_PER_PAGE_ESTIMATE) =>
  Math.round((pages * secondsPerPage) / 60);

/** Pages a day for a number of khatms over the month: what each target option shows before choosing. */
export const pagesPerDay = (khatms: number, days: number, pageCount: number) => Math.ceil((khatms * pageCount) / days);
