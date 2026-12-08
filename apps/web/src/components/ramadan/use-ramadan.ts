"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { loadPublicJson } from "@/lib/quran-data/public-json";
import { planSnapshot } from "@/lib/ramadan/plan-math";
import { ramadanPlanStore, readingEventStore } from "@/lib/ramadan/plan-store";
import { MUSHAF_FILE } from "@/lib/ramadan/ramadan-tracking";
import type { MushafPagesFile } from "@/types/mushaf";

import { useToday } from "./use-has-ramadan-plan";

export { useToday };


/** The 604-page map (30 KB), loaded once a plan needs it. */
export function useMushafPages(isNeeded: boolean) {
  const [mushaf, setMushaf] = useState<MushafPagesFile | null>(null);
  useEffect(() => {
    if (!isNeeded) return;
    let isCurrent = true;
    loadPublicJson<MushafPagesFile>(MUSHAF_FILE)
      .then((file) => isCurrent && setMushaf(file))
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [isNeeded]);
  return mushaf;
}

/** The plan, its reading and today's place in it. Everything comes from this device. */
export function useRamadan() {
  const plan = useSyncExternalStore(ramadanPlanStore.subscribe, ramadanPlanStore.read, () => null);
  const allEvents = useSyncExternalStore(readingEventStore.subscribe, readingEventStore.read, () => readingEventStore.empty);
  const today = useToday();
  const mushaf = useMushafPages(true);

  const events = useMemo(() => allEvents.filter((event) => event.planId === plan?.id), [allEvents, plan?.id]);
  const snapshot = useMemo(
    () => (plan && mushaf && today ? planSnapshot(plan, events, mushaf, today) : null),
    [plan, events, mushaf, today],
  );

  return { plan, events, mushaf, today, snapshot, isReady: today !== "" && mushaf !== null };
}
