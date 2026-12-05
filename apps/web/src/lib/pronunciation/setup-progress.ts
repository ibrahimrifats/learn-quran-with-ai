/**
 * What the progress bar shows while the AI model downloads (about 55 MB).
 *
 *   intro    → 0–20% fills in a few seconds, so the tap feels answered at once
 *   download → the real download fills the other 80%: shown = intro + real × 0.8
 *   creep    → between two real updates the bar keeps inching forward, a few
 *              points at most, so a slow network never looks frozen
 *
 * Honest by construction: the bar only reaches 100% when the real download
 * does, the creep never runs more than a few points ahead of the real value,
 * and (in the hook) the bar never moves backwards.
 */

export const SETUP_PROGRESS = {
  /** The share of the bar the intro fills. */
  introShare: 20,
  /** How long the intro takes. */
  introDurationMs: 3000,
  /** The creep's speed while no new real progress arrives. */
  creepPerSecond: 0.6,
  /** How far the creep may run ahead of the real value. */
  creepMax: 5,
  /** The bar waits here for the real end. */
  ceiling: 99,
} as const;

/**
 * @param realPercent the real download progress, 0–100
 * @param elapsedMs time since the download started
 * @param idleMs time since the real progress last changed
 */
export function displayedSetupPercent(realPercent: number, elapsedMs: number, idleMs: number): number {
  const real = Math.min(100, Math.max(0, realPercent));
  if (real >= 100) return 100;

  const { introShare, introDurationMs, creepPerSecond, creepMax, ceiling } = SETUP_PROGRESS;

  const intro = introShare * Math.min(1, Math.max(0, elapsedMs) / introDurationMs);
  const download = real * ((100 - introShare) / 100);
  // The creep starts once the intro is done, so the two never add up to a jump.
  const creep = intro < introShare ? 0 : Math.min(creepMax, (Math.max(0, idleMs) / 1000) * creepPerSecond);

  return Math.round(Math.min(ceiling, intro + download + creep));
}
