import { pronunciationConfig } from "@/config/pronunciation";

type Adaptation = typeof pronunciationConfig.adaptation;

export type DeviceTier = "fast" | "slow";

/**
 * What this phone has shown about its speed, kept in localStorage only
 * (never sent: INVARIANT 4). Versioned, so a future shape can ignore it.
 */
export interface DeviceProfile {
  v: 1;
  /** Running average (EWMA) of the takes' p95 lag ÷ chunk length; null before the first useful take. */
  utilisation: number | null;
  tier: DeviceTier;
  /** Contexts whose extra files a take has already downloaded, so they also work offline. */
  stagedContexts: string[];
}

const STORAGE_KEY = "noor-asr-profile-v1";

export const EMPTY_PROFILE: DeviceProfile = { v: 1, utilisation: null, tier: "fast", stagedContexts: [] };

export interface TakeMeasure {
  p95LagMs: number | null;
  chunkMs: number;
  chunks: number;
  context: string;
}

/** The profile after one more take. Pure, so the policy is unit-tested. */
export function updateProfile(
  profile: DeviceProfile,
  take: TakeMeasure,
  settings: Adaptation = pronunciationConfig.adaptation,
): DeviceProfile {
  const stagedContexts =
    take.chunks > 0 && !profile.stagedContexts.includes(take.context)
      ? [...profile.stagedContexts, take.context]
      : profile.stagedContexts;

  if (take.p95LagMs === null || take.chunks < settings.minChunks || take.chunkMs <= 0) {
    return { ...profile, stagedContexts };
  }

  const takeUtilisation = Math.min(settings.maxTakeUtilisation, take.p95LagMs / take.chunkMs);
  const utilisation =
    profile.utilisation === null
      ? takeUtilisation
      : settings.smoothing * takeUtilisation + (1 - settings.smoothing) * profile.utilisation;

  return { v: 1, utilisation, tier: nextTier(profile.tier, utilisation, settings), stagedContexts };
}

function nextTier(current: DeviceTier, utilisation: number, settings: Adaptation): DeviceTier {
  if (current === "fast") return utilisation > settings.enterSlow ? "slow" : "fast";
  return utilisation < settings.leaveSlow ? "fast" : "slow";
}

/**
 * The context the next take runs on. A slow phone gets the longer chunk: half
 * as many engine calls and verdict updates per second, for at most 160 ms
 * more wait per verdict. Its files download on first use, so offline it is
 * chosen only if a take already fetched them. Without it, the model's default.
 */
export function chooseContext(
  profile: DeviceProfile,
  model: { contexts: readonly string[]; defaultContext: string },
  isOnline: boolean,
  settings: Adaptation = pronunciationConfig.adaptation,
): string {
  const slow = settings.slowContext;
  const canUseSlow = model.contexts.includes(slow) && (isOnline || profile.stagedContexts.includes(slow));

  return profile.tier === "slow" && canUseSlow ? slow : model.defaultContext;
}

export function readDeviceProfile(): DeviceProfile {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<DeviceProfile> | null;
    if (stored?.v !== 1) return EMPTY_PROFILE;

    return {
      v: 1,
      utilisation: typeof stored.utilisation === "number" && Number.isFinite(stored.utilisation) ? stored.utilisation : null,
      tier: stored.tier === "slow" ? "slow" : "fast",
      stagedContexts: Array.isArray(stored.stagedContexts)
        ? stored.stagedContexts.filter((context): context is string => typeof context === "string")
        : [],
    };
  } catch {
    // Private mode, storage off or a damaged value: start fresh, never fail the take.
    return EMPTY_PROFILE;
  }
}

export function writeDeviceProfile(profile: DeviceProfile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {}
}
