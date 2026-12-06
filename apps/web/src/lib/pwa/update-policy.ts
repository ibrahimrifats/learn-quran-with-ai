/**
 * When the app looks for a new deploy, and when it may switch to one.
 * Pure functions, so the rules are unit-tested without a browser.
 */

/** Two checks never run closer together than this, whatever triggered them. */
export const MIN_CHECK_GAP_MS = 60 * 1000;

/** An app left open and on screen still checks this often. */
export const PERIODIC_CHECK_MS = 10 * 60 * 1000;

/**
 * A new version that is ready this soon after the page loaded is applied at
 * once: the reader has barely started, and a reload now looks like part of
 * opening the app. Later, it waits for their next tap (or the toast).
 */
export const STARTUP_WINDOW_MS = 8 * 1000;

export function shouldCheck(now: number, lastCheck: number, online: boolean) {
  return online && now - lastCheck >= MIN_CHECK_GAP_MS;
}

export function isNewerBuild(serverBuild: string | null, runningBuild: string) {
  return Boolean(serverBuild) && serverBuild !== runningBuild && runningBuild !== "dev";
}

export type UpdateAction = "reload-now" | "wait-for-tap";

export function updateAction(msSinceLoad: number, busy: boolean): UpdateAction {
  return !busy && msSinceLoad <= STARTUP_WINDOW_MS ? "reload-now" : "wait-for-tap";
}

/**
 * A link click the app may turn into a full page load: a plain left click on
 * a same-origin link that opens in this tab. Anything else (new tab, download,
 * another site, an #anchor on this page) is left to the browser.
 */
export function isPlainSameTabClick(
  click: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean },
  link: { href: string; target: string; hasDownload: boolean },
  location: { origin: string; pathname: string; search: string },
) {
  if (click.defaultPrevented || click.button !== 0) return false;
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return false;
  if ((link.target && link.target !== "_self") || link.hasDownload) return false;

  let url: URL;
  try {
    url = new URL(link.href, location.origin);
  } catch {
    return false;
  }
  if (url.origin !== location.origin) return false;
  // Same page, only the hash differs: just a scroll, no navigation.
  return !(url.pathname === location.pathname && url.search === location.search && url.hash);
}
