import { loadPublicJson } from "@/lib/quran-data/public-json";
import type { MushafPagesFile } from "@/types/mushaf";

import { localDate } from "./dates";
import { firstUnreadPage } from "./page-ranges";
import { ramadanDay, totalPlanPages } from "./plan-math";
import { ramadanPlanStore, readingEventStore, recordReading } from "./plan-store";

export const MUSHAF_FILE = "mushaf/madani-604.json";

/**
 * Called by the reader with the ayat the reader stopped on (the same moment
 * the last-read position is saved). While a plan is active, their pages count
 * for the khatm in progress: page 5 counts as plan page 609 once khatm 1 is
 * finished. Pages actually reached count, never a checkbox (spec).
 *
 * No plan, or outside Ramadan: returns at once, and the page map is never downloaded.
 */
export async function recordRamadanAyat(surah: number, ayat: number[], source: "reader" | "ai" | "listen" = "reader") {
  const plan = ramadanPlanStore.read();
  if (!plan || ayat.length === 0) return;
  const day = ramadanDay(plan, localDate(Date.now()));
  if (day < 1 || day > plan.days + 10) return;

  const mushaf = await loadPublicJson<MushafPagesFile>(MUSHAF_FILE).catch(() => null);
  if (!mushaf) return;
  const pages = ayat.map((ayah) => mushaf.ayahPages[surah - 1]?.[ayah - 1]).filter((page): page is number => !!page);
  if (pages.length === 0) return;

  const total = totalPlanPages(plan, mushaf.pageCount);
  const ranges = readingEventStore.read().filter((event) => event.planId === plan.id).map((event) => [event.fromPage, event.toPage] as const);
  const offset = Math.floor((firstUnreadPage(ranges, total) - 1) / mushaf.pageCount) * mushaf.pageCount;
  const from = Math.min(total, offset + Math.min(...pages));
  const to = Math.min(total, offset + Math.max(...pages));
  recordReading(plan.id, from, to, source);
}
