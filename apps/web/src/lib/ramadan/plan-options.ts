import { addDays } from "./dates";
import { pagesPerDay, planSnapshot, ramadanDay, type PlanSnapshot } from "./plan-math";
import type { RamadanPlan, ReadingEvent } from "./plan-types";
import type { MushafPagesFile } from "@/types/mushaf";

/**
 * The choices offered after a missed day and on the last ten nights. Each
 * option is the plan as it would be, so the sheet can show its real numbers
 * (pages a day, finish date) before the reader picks it (spec).
 */
export interface PlanOption {
  id: string;
  plan: RamadanPlan;
  snapshot: PlanSnapshot;
}

/** A day with under half its pages read, yesterday, and the sheet not shown yet today (at most once a day). */
export function needsCatchUp(snapshot: PlanSnapshot, plan: RamadanPlan, today: string, lastShown: string | null) {
  if (lastShown === today) return false;
  const yesterday = snapshot.days.find((day) => day.day === ramadanDay(plan, today) - 1);
  return !!yesterday && yesterday.target > 0 && yesterday.read < yesterday.target / 2;
}

export function missedYesterday(snapshot: PlanSnapshot, plan: RamadanPlan, today: string) {
  const yesterday = snapshot.days.find((day) => day.day === ramadanDay(plan, today) - 1);
  return yesterday ? Math.max(0, yesterday.target - yesterday.read) : 0;
}

const withChanges = (plan: RamadanPlan, changes: Partial<RamadanPlan>): RamadanPlan => ({ ...plan, ...changes, updatedAt: Date.now() });

function option(id: string, plan: RamadanPlan, events: ReadingEvent[], mushaf: MushafPagesFile, today: string): PlanOption {
  return { id, plan, snapshot: planSnapshot(plan, events, mushaf, today) };
}

/** "Yesterday's reading is waiting": spread it (default), add a session today, move the finish date, or skip it. */
export function catchUpOptions(plan: RamadanPlan, events: ReadingEvent[], mushaf: MushafPagesFile, today: string): PlanOption[] {
  const missed = missedYesterday(planSnapshot(plan, events, mushaf, today), plan, today);
  const evenPace = pagesPerDay(plan.khatms, plan.days, mushaf.pageCount);
  return [
    option("spread", withChanges(plan, { fixedDaily: null }), events, mushaf, today),
    option("session", withChanges(plan, { extraToday: { date: today, pages: missed } }), events, mushaf, today),
    option("move", withChanges(plan, { fixedDaily: evenPace }), events, mushaf, today),
    option("skip", withChanges(plan, { skippedPages: plan.skippedPages + missed }), events, mushaf, today),
  ];
}

/** Nights 21–30: shown once when the last ten begin. */
export const isLastTen = (plan: RamadanPlan, today: string) => ramadanDay(plan, today) >= 21 && ramadanDay(plan, today) <= plan.days;

export function lastTenOptions(plan: RamadanPlan, events: ReadingEvent[], mushaf: MushafPagesFile, today: string): PlanOption[] {
  const current = planSnapshot(plan, events, mushaf, today);
  const lighter = Math.max(1, Math.ceil((current.today?.target ?? 1) * 0.7));
  return [
    option("keep", plan, events, mushaf, today),
    option("by27", withChanges(plan, { finishDay: Math.min(27, plan.days), fixedDaily: null }), events, mushaf, today),
    option("lighter", withChanges(plan, { fixedDaily: lighter }), events, mushaf, today),
  ];
}

/** Whether a finish date falls after the last day of Ramadan: the lighter pace says so. */
export const finishesAfterRamadan = (plan: RamadanPlan, finishDate: string | null) =>
  finishDate !== null && finishDate > addDays(plan.startDate, plan.days - 1);
