/**
 * Runs `task` when the browser is idle (or after `timeoutMs` at the latest)
 * and returns a function that cancels it. Falls back to a timer where
 * requestIdleCallback does not exist (Safari).
 *
 * The browser functions are always called on `window`. Kept apart from it
 * (`cancel: window.cancelIdleCallback`, then `idle.cancel(id)`), they get the
 * wrong `this` and throw "Illegal invocation": that crashed the app to the
 * "Something went wrong" screen on every language change.
 */
export function scheduleIdleTask(task: () => void, timeoutMs: number): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(task, { timeout: timeoutMs });
    return () => window.cancelIdleCallback(id);
  }

  const id = window.setTimeout(task, timeoutMs);
  return () => window.clearTimeout(id);
}
