import { afterEach, describe, expect, it, vi } from "vitest";

import {
  EMPTY_PROFILE,
  chooseContext,
  readDeviceProfile,
  updateProfile,
  writeDeviceProfile,
  type DeviceProfile,
  type TakeMeasure,
} from "./device-profile";

const SETTINGS = {
  slowContext: "c24_l72",
  enterSlow: 0.7,
  leaveSlow: 0.35,
  smoothing: 0.3,
  maxTakeUtilisation: 3,
  minChunks: 10,
  catchUpShowMs: 1500,
  catchUpHideMs: 800,
} as const;

const MODEL = { contexts: ["c8_l64", "c16_l64", "c24_l72", "c24_l256"], defaultContext: "c16_l64" };

function take(p95LagMs: number | null, overrides: Partial<TakeMeasure> = {}): TakeMeasure {
  return { p95LagMs, chunkMs: 320, chunks: 50, context: "c16_l64", ...overrides };
}

describe("updateProfile", () => {
  it("marks a phone that keeps up as fast", () => {
    const profile = updateProfile(EMPTY_PROFILE, take(80), SETTINGS);

    expect(profile.utilisation).toBeCloseTo(0.25);
    expect(profile.tier).toBe("fast");
  });

  it("marks a phone near real time as slow", () => {
    expect(updateProfile(EMPTY_PROFILE, take(300), SETTINGS).tier).toBe("slow");
  });

  it("does not flip back to fast until utilisation is clearly low (hysteresis)", () => {
    let profile: DeviceProfile = { ...EMPTY_PROFILE, utilisation: 0.8, tier: "slow" };

    profile = updateProfile(profile, take(160, { chunkMs: 480, context: "c24_l72" }), SETTINGS); // 0.33 this take
    expect(profile.tier).toBe("slow"); // the average is still above 0.35

    for (let i = 0; i < 5; i += 1) profile = updateProfile(profile, take(100, { chunkMs: 480 }), SETTINGS);
    expect(profile.tier).toBe("fast");
  });

  it("does not let one terrible take dominate", () => {
    const profile = updateProfile({ ...EMPTY_PROFILE, utilisation: 0.2 }, take(60_000), SETTINGS);

    expect(profile.utilisation).toBeCloseTo(0.3 * 3 + 0.7 * 0.2);
  });

  it("ignores short takes for the tier but remembers the context they downloaded", () => {
    const profile = updateProfile(EMPTY_PROFILE, take(900, { chunks: 3, context: "c24_l72" }), SETTINGS);

    expect(profile.utilisation).toBeNull();
    expect(profile.tier).toBe("fast");
    expect(profile.stagedContexts).toEqual(["c24_l72"]);
  });
});

describe("chooseContext", () => {
  const slow: DeviceProfile = { ...EMPTY_PROFILE, tier: "slow" };

  it("uses the model's default on a fast phone", () => {
    expect(chooseContext(EMPTY_PROFILE, MODEL, true, SETTINGS)).toBe("c16_l64");
  });

  it("uses the longer chunk on a slow phone", () => {
    expect(chooseContext(slow, MODEL, true, SETTINGS)).toBe("c24_l72");
  });

  it("offline, uses the longer chunk only if its files are already on the phone", () => {
    expect(chooseContext(slow, MODEL, false, SETTINGS)).toBe("c16_l64");
    expect(chooseContext({ ...slow, stagedContexts: ["c24_l72"] }, MODEL, false, SETTINGS)).toBe("c24_l72");
  });

  it("falls back to the default when the model has no such context", () => {
    expect(chooseContext(slow, { contexts: ["c16_l64"], defaultContext: "c16_l64" }, true, SETTINGS)).toBe("c16_l64");
  });
});

describe("stored profile", () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubStorage(initial: string | null) {
    let value = initial;
    vi.stubGlobal("localStorage", {
      getItem: () => value,
      setItem: (_key: string, next: string) => {
        value = next;
      },
    });
  }

  it("round-trips", () => {
    stubStorage(null);
    const profile: DeviceProfile = { v: 1, utilisation: 0.5, tier: "slow", stagedContexts: ["c24_l72"] };

    writeDeviceProfile(profile);

    expect(readDeviceProfile()).toEqual(profile);
  });

  it("starts fresh from a damaged or foreign value", () => {
    stubStorage("{not json");
    expect(readDeviceProfile()).toEqual(EMPTY_PROFILE);

    stubStorage(JSON.stringify({ v: 2, tier: "slow" }));
    expect(readDeviceProfile()).toEqual(EMPTY_PROFILE);

    stubStorage(JSON.stringify({ v: 1, utilisation: "x", tier: "weird", stagedContexts: [1, "c8_l64"] }));
    expect(readDeviceProfile()).toEqual({ v: 1, utilisation: null, tier: "fast", stagedContexts: ["c8_l64"] });
  });
});
