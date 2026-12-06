import { toLocalDay } from "@/lib/feedback/engagement";
import { createLocalJsonStore } from "@/lib/storage/local-json-store";

import {
  addAyat,
  addTime,
  clearHistory,
  EMPTY_ACTIVITY,
  parseActivity,
  setGoal,
  type ActivityKind,
} from "./activity-log";

/**
 * The activity log in localStorage. On this device only: nothing here is
 * sent to a server (listed on the privacy page).
 */
export const activityStore = createLocalJsonStore("noor-activity", EMPTY_ACTIVITY, parseActivity);

export function recordActiveTime(surah: number, kind: ActivityKind, sec: number) {
  const now = new Date();
  activityStore.write(addTime(activityStore.read(), { day: toLocalDay(now), surah, kind, sec, at: now.getTime() }));
}

export function recordAyatSeen(surah: number, ayat: number[]) {
  const before = activityStore.read();
  const after = addAyat(before, toLocalDay(new Date()), surah, ayat);
  if (after !== before) activityStore.write(after);
}

export function saveDailyGoal(goalMin: number) {
  activityStore.write(setGoal(activityStore.read(), goalMin));
}

export function clearActivityHistory() {
  activityStore.write(clearHistory(activityStore.read()));
}
