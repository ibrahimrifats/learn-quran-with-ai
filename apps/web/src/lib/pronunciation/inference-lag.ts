/**
 * Lag of the recitation check: the time from the end of a chunk of audio to
 * its verdict, measured on the device and never sent anywhere.
 */

const BUCKET_MS = 50;
const BUCKETS = 200; // 0 to 10 s; slower than that lands in the last bucket

/**
 * Lag percentiles for one take in fixed memory: a histogram of 50 ms buckets,
 * so adding a sample is O(1) and a percentile is O(buckets), however long the
 * take. The answer is the bucket's upper edge, accurate to 50 ms, which is
 * plenty for "p95 under 800 ms".
 */
export class LagHistogram {
  private readonly counts = new Uint32Array(BUCKETS);
  private total = 0;

  get count() {
    return this.total;
  }

  add(lagMs: number) {
    const bucket = Math.min(BUCKETS - 1, Math.max(0, Math.floor(lagMs / BUCKET_MS)));
    this.counts[bucket] += 1;
    this.total += 1;
  }

  /** The lag that `fraction` (0 to 1) of the samples stayed under, or null with no samples. */
  percentile(fraction: number): number | null {
    if (this.total === 0) return null;

    const rank = Math.ceil(fraction * this.total);
    let seen = 0;

    for (let bucket = 0; bucket < BUCKETS; bucket += 1) {
      seen += this.counts[bucket];
      if (seen >= rank) return (bucket + 1) * BUCKET_MS;
    }

    return BUCKETS * BUCKET_MS;
  }
}

/**
 * Whether to show "Catching up…". Two thresholds (hysteresis): it turns on
 * above `showMs` and off only below `hideMs`, so a lag hovering near one
 * value does not make the hint flicker.
 */
export class CatchUpDetector {
  private behind = false;

  constructor(
    private readonly showMs: number,
    private readonly hideMs: number,
  ) {}

  get isBehind() {
    return this.behind;
  }

  /** Returns true when the state changed. */
  update(lagMs: number) {
    const next = this.behind ? lagMs > this.hideMs : lagMs > this.showMs;
    if (next === this.behind) return false;

    this.behind = next;
    return true;
  }
}
