/**
 * What the progress bar shows while the AI model downloads (about 55 MB).
 *
 *   real 0–10%   → show the real value (the download has really started)
 *   real 10–81%  → jump to 20% and climb quickly to 80% (feels responsive)
 *   real 81–100% → show the real value again (honest finish)
 *
 * Two rules keep it honest: the bar never moves backwards, and if the real
 * download is ahead of the simulated value, the real value wins.
 */

export const SETUP_PROGRESS = {
  realUntil: 10,
  simulatedFrom: 20,
  simulatedTo: 80,
  realFrom: 81,
  /** Time the simulated part takes to go from 20% to 80%. */
  simulatedDurationMs: 4000,
} as const;

/**
 * @param realPercent the real download progress, 0–100
 * @param simulatedElapsedMs time since the real progress passed 10%, or null before that
 */
export function displayedSetupPercent(realPercent: number, simulatedElapsedMs: number | null): number {
  const real = Math.min(100, Math.max(0, realPercent));
  const { realUntil, simulatedFrom, simulatedTo, realFrom, simulatedDurationMs } = SETUP_PROGRESS;

  if (real <= realUntil || simulatedElapsedMs === null) return Math.round(Math.min(real, realUntil));
  if (real >= realFrom) return Math.round(real);

  const share = Math.min(1, simulatedElapsedMs / simulatedDurationMs);
  const simulated = simulatedFrom + share * (simulatedTo - simulatedFrom);
  return Math.round(Math.min(simulatedTo, Math.max(simulated, real)));
}
