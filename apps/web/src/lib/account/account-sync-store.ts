import { createLocalJsonStore } from "@/lib/storage/local-json-store";

import { EMPTY_PUSH_STATE, type PushState } from "./reading-sync";

function parsePushState(raw: unknown): PushState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Partial<PushState>;
  return {
    userId: typeof value.userId === "string" ? value.userId : null,
    lastPushAt: typeof value.lastPushAt === "number" && Number.isFinite(value.lastPushAt) ? value.lastPushAt : 0,
    lastFingerprint: typeof value.lastFingerprint === "string" ? value.lastFingerprint : null,
  };
}

/** When this browser last pushed the dashboard, and what, so unchanged data is never sent twice. */
export const accountPushStore = createLocalJsonStore("noor.account.sync.v1", EMPTY_PUSH_STATE, parsePushState);
