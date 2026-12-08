"use client";

import { useSyncExternalStore } from "react";

import { localDate } from "@/lib/ramadan/dates";
import { ramadanPlanStore } from "@/lib/ramadan/plan-store";

/** Whether this device has a Ramadan plan: the cheap check that gates every Ramadan extra in the reader and on Home. */
export const useRamadanPlan = () => useSyncExternalStore(ramadanPlanStore.subscribe, ramadanPlanStore.read, () => null);

const subscribeToClock = (onChange: () => void) => {
  // A new day can start while the page is open: re-read on focus and every minute.
  const timer = window.setInterval(onChange, 60_000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onChange);
  };
};
const readToday = () => localDate(Date.now());

/** Today's local date; "" on the server, so the HTML is the same for everyone. */
export const useToday = () => useSyncExternalStore(subscribeToClock, readToday, () => "");

// Rounded to the minute: the snapshot must stay the same between renders.
const readMinute = () => Math.floor(Date.now() / 60_000) * 60_000;

/** The current time to the minute; 0 on the server. For "hidden for 24 hours". */
export const useNowMinute = () => useSyncExternalStore(subscribeToClock, readMinute, () => 0);
