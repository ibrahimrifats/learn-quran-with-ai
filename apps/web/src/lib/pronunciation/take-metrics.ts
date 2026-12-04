import { pronunciationConfig } from "@/config/pronunciation";

import { readDeviceProfile, updateProfile, writeDeviceProfile } from "./device-profile";
import { CatchUpDetector, LagHistogram } from "./inference-lag";

/**
 * Measures one take's lag (end of a chunk of audio → its verdict), drives the
 * "Catching up…" hint, and at the end folds the take into the device profile
 * that picks the next take's context. Everything stays on the device.
 */
export class TakeMetrics {
  private readonly histogram = new LagHistogram();
  private readonly catchUp = new CatchUpDetector(
    pronunciationConfig.adaptation.catchUpShowMs,
    pronunciationConfig.adaptation.catchUpHideMs,
  );

  constructor(
    private readonly context: string,
    private readonly chunkMs: number,
  ) {}

  get isBehind() {
    return this.catchUp.isBehind;
  }

  /**
   * One judged chunk. Returns the new "behind" state when it changed, else null.
   * The hint only follows a live take: after Stop, the backlog drains on its own.
   */
  record(lagMs: number, isLive: boolean): boolean | null {
    this.histogram.add(lagMs);
    if (!isLive && !this.catchUp.isBehind) return null;

    const changed = this.catchUp.update(isLive ? lagMs : 0);
    return changed ? this.catchUp.isBehind : null;
  }

  save() {
    const take = {
      p95LagMs: this.histogram.percentile(0.95),
      chunkMs: this.chunkMs,
      chunks: this.histogram.count,
      context: this.context,
    };
    const profile = updateProfile(readDeviceProfile(), take);
    writeDeviceProfile(profile);

    if (process.env.NODE_ENV === "development") {
      console.info("[pronunciation] take lag", {
        ...take,
        p50LagMs: this.histogram.percentile(0.5),
        crossOriginIsolated: globalThis.crossOriginIsolated ?? false,
        cores: globalThis.navigator?.hardwareConcurrency,
        profile,
      });
    }
  }
}
