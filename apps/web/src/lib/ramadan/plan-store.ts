import { z } from "zod";

import { createLocalJsonStore } from "@/lib/storage/local-json-store";

import { isDate } from "./dates";
import { PRAYERS, type RamadanPlan, type ReadingEvent } from "./plan-types";

/**
 * The plan and its reading events, on this device only (maintainer decision,
 * 2026-12-08). Every event has its own id and stores plan-page ranges, so a
 * later sync can merge devices by union without double counting.
 * Bad or old data is dropped field by field: it can never break a page.
 */

const date = z.string().refine(isDate);

const planSchema = z.object({
  v: z.literal(1),
  id: z.string().max(64),
  year: z.number().int().min(1440).max(1500),
  khatms: z.number().min(0.25).max(10),
  unit: z.enum(["pages", "juz"]),
  mushafEdition: z.literal("madani-604"),
  startDate: date,
  days: z.number().int().min(1).max(365),
  sessions: z
    .array(
      z.object({
        prayer: z.enum(PRAYERS),
        time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
        pages: z.number().int().min(0).max(604).nullable().optional(),
      }),
    )
    .max(PRAYERS.length),
  skipDates: z.array(date).max(365).optional(),
  skipWeekdays: z.array(z.number().int().min(0).max(6)).max(6).optional(),
  finishDay: z.number().int().min(1).max(365),
  fixedDaily: z.number().int().min(1).max(604).nullable(),
  skippedPages: z.number().int().min(0),
  extraToday: z.object({ date, pages: z.number().int().min(0) }).nullable(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

const eventSchema = z.object({
  id: z.string().max(64),
  planId: z.string().max(64),
  fromPage: z.number().int().min(1),
  toPage: z.number().int().min(1),
  source: z.enum(["reader", "ai", "listen", "previous"]),
  at: z.number(),
});

/** ~40 bytes an event; a month of reading is a few hundred. */
const MAX_EVENTS = 5000;

export const ramadanPlanStore = createLocalJsonStore<RamadanPlan | null>("noor.ramadan.plan.v1", null, (raw) => planSchema.safeParse(raw).data ?? null);

export const readingEventStore = createLocalJsonStore<ReadingEvent[]>("noor.ramadan.events.v1", [], (raw) =>
  Array.isArray(raw) ? raw.flatMap((item) => eventSchema.safeParse(item).data ?? []).slice(-MAX_EVENTS) : null,
);

/** The date the catch-up or last-ten sheet was last shown: once a day, and last-ten once. */
export const ramadanPromptStore = createLocalJsonStore<{ catchUp: string | null; lastTen: boolean }>(
  "noor.ramadan.prompts.v1",
  { catchUp: null, lastTen: false },
  (raw) => z.object({ catchUp: date.nullable(), lastTen: z.boolean() }).safeParse(raw).data ?? null,
);

/** When the Home Ramadan card was last closed (epoch ms); it reappears 24 h later. */
export const ramadanHomeCardStore = createLocalJsonStore<number | null>("noor.ramadan.home-card.v1", null, (raw) =>
  typeof raw === "number" && Number.isFinite(raw) ? raw : null,
);

export function recordReading(planId: string, fromPage: number, toPage: number, source: ReadingEvent["source"]) {
  if (toPage < fromPage) return;
  const events = readingEventStore.read();
  // Skip a range already fully inside the last one (scrolling back and forth).
  const last = events.at(-1);
  if (last && last.planId === planId && last.fromPage <= fromPage && last.toPage >= toPage) return;
  readingEventStore.write([...events, { id: crypto.randomUUID(), planId, fromPage, toPage, source, at: Date.now() }].slice(-MAX_EVENTS));
}
