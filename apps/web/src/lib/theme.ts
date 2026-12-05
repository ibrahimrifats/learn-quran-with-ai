/**
 * Day (light) or dark theme. Day is the default.
 *
 * The choice lives in localStorage and is applied by a tiny inline script in
 * <head> before the first paint, so a dark-mode reader never sees a white
 * flash. A cookie would also avoid the flash, but reading cookies in the root
 * layout would make every page dynamic and skip the server cache.
 */

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_STORAGE_KEY = "noor-theme";
export const DEFAULT_THEME: Theme = "light";

/** Browser bar colour per theme (matches --bg in globals.css). */
export const THEME_COLORS: Record<Theme, string> = { light: "#f2f2f7", dark: "#000000" };

/**
 * Runs before React, inlined into <head>. Kept tiny and defensive: storage
 * can throw in private windows, and an unknown value falls back to day mode.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="dark"&&t!=="light")t=${JSON.stringify(DEFAULT_THEME)};document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==="dark"?${JSON.stringify(THEME_COLORS.dark)}:${JSON.stringify(THEME_COLORS.light)};}catch(e){document.documentElement.dataset.theme=${JSON.stringify(DEFAULT_THEME)};}})();`;

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode: the theme still applies for this visit.
  }
}

/** The reader's saved theme, or the default when none (or storage is blocked). */
export function storedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return DEFAULT_THEME;
  }
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
