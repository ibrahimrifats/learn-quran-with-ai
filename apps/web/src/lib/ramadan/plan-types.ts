/**
 * Ramadan khatm planner (openspec/changes/add-ramadan-planner,
 * design/verse-cards/canvas-exports/ramadan-planner-spec.md).
 *
 * Pages are counted in "plan pages": with 2 khatms of a 604-page mushaf the
 * plan has 1,208 pages, and plan page 609 is page 5 of the second khatm. So
 * reading page 5 twice for two khatms counts twice, while reading the same
 * plan page twice (or on two devices) never does.
 */

export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha", "tahajjud"] as const;
export type Prayer = (typeof PRAYERS)[number];

export interface PlanSession {
  prayer: Prayer;
  /** "05:10", shown on Today; v1 has no notifications. */
  time: string | null;
  /** Optional custom pages for this session; null/omitted means auto-split. */
  pages?: number | null;
}

export interface RamadanPlan {
  v: 1;
  id: string;
  /** Hijri year, e.g. 1448. */
  year: number;
  /** Number of khatms: 1–4, or a custom amount such as 0.5 or 6. */
  khatms: number;
  unit: "pages" | "juz";
  mushafEdition: "madani-604";
  /** Local date the plan starts, e.g. today or "2027-02-08". */
  startDate: string;
  /** Number of days in the plan (1–365; 10, 20, 25, 30 or custom). */
  days: number;
  sessions: PlanSession[];
  /** Specific dates ("YYYY-MM-DD") marked as rest days (no daily target). */
  skipDates?: string[];
  /** Days of the week (0 = Sunday … 6 = Saturday) marked as rest days. */
  skipWeekdays?: number[];
  /** Plan day by which to finish (default: `days`); "Finish by the 27th night" sets 27. */
  finishDay: number;
  /** Pages a day chosen in a catch-up or last-ten sheet ("Move my finish date", "A lighter pace"); null = spread evenly. */
  fixedDaily: number | null;
  /** Plan pages dropped with "Skip it". */
  skippedPages: number;
  /** "Add a catch-up session today": extra pages on one date. */
  extraToday: { date: string; pages: number } | null;
  createdAt: number;
  updatedAt: number;
}

/** A stretch of plan pages reached in the reader. Its id is made on the device, so syncing later is idempotent. */
export interface ReadingEvent {
  id: string;
  planId: string;
  /** Plan pages, inclusive. */
  fromPage: number;
  toPage: number;
  source: "reader" | "ai" | "listen" | "previous";
  /** Epoch ms. */
  at: number;
}

export type DayStatus = "done" | "partial" | "missed" | "today" | "upcoming" | "rest";

export interface PlanDay {
  /** 1-based Ramadan day. */
  day: number;
  date: string;
  /** Plan pages assigned (projected for future days), inclusive. */
  fromPage: number;
  toPage: number;
  target: number;
  read: number;
  status: DayStatus;
}
