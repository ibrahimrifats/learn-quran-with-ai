/**
 * One AudioContext for the whole page, started from the learner's tap.
 *
 * Mobile browsers (iOS Safari strictly, some Android WebViews too) only let a
 * page start audio inside a user gesture. The level meter mounts seconds
 * after the tap, once the model has opened, so a context created there stays
 * "suspended" and the bars never move. Unlocking it in the tap fixes that,
 * and sharing it avoids hitting the browser's limit on open contexts.
 */
let shared: AudioContext | null = null;

type AudioContextConstructor = typeof AudioContext;

function audioContextClass(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  // iOS Safari before 14.5 only has the prefixed name.
  const prefixed = (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  return window.AudioContext ?? prefixed ?? null;
}

export function getSharedAudioContext(): AudioContext | null {
  const Context = audioContextClass();
  if (!Context) return null;

  if (!shared || shared.state === "closed") shared = new Context();
  return shared;
}

/** Call synchronously inside a click or tap handler, before any await. */
export function unlockSharedAudioContext() {
  const context = getSharedAudioContext();
  if (context && context.state !== "running") void context.resume().catch(() => {});
}
