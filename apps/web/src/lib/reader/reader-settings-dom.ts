import {
  DEFAULT_READER_SETTINGS,
  FONT_SIZE_LIMITS,
  READER_SETTINGS_COOKIE,
  parseReaderSettings,
  serializeReaderSettings,
  type ReaderSettings,
} from "./reader-settings";

/**
 * Reader settings are applied as attributes on <html> that CSS reacts to
 * (see "Reader settings" in globals.css), not by the server.
 *
 * Why: the server no longer reads the settings cookie, so every surah page
 * is the same HTML for everyone and can be cached by Next.js and any CDN.
 * That is what lets one server handle millions of readers. A tiny inline
 * script applies the attributes before the first paint, so nothing jumps.
 */

const ATTR = {
  hideArabic: "data-reader-hide-arabic",
  hideTranslation: "data-reader-hide-translation",
  hideSidebar: "data-reader-hide-sidebar",
  hidePanel: "data-reader-hide-panel",
  font: "data-reader-font",
  arabicSize: "data-reader-arabic-size",
  translationSize: "data-reader-translation-size",
} as const;

export function applyReaderSettings(root: HTMLElement, settings: ReaderSettings) {
  root.toggleAttribute(ATTR.hideArabic, !settings.showArabic);
  root.toggleAttribute(ATTR.hideTranslation, !settings.showTranslation);
  root.toggleAttribute(ATTR.hideSidebar, !settings.showSurahList);
  root.toggleAttribute(ATTR.hidePanel, !settings.showSessionPanel);
  root.setAttribute(ATTR.font, settings.arabicFont);

  const sizes: [string, string, number | null][] = [
    [ATTR.arabicSize, "--reader-arabic-size", settings.arabicFontSize],
    [ATTR.translationSize, "--reader-translation-size", settings.translationFontSize],
  ];
  for (const [attribute, variable, size] of sizes) {
    root.toggleAttribute(attribute, size !== null);
    if (size === null) root.style.removeProperty(variable);
    else root.style.setProperty(variable, `${size}px`);
  }
}

/**
 * The same as applyReaderSettings, as a string inlined in <head> so it runs
 * before React and before paint. Kept tiny and defensive: any bad cookie
 * leaves the defaults. Sizes are clamped, so the cookie can only ever set a
 * readable font size.
 */
export const readerSettingsInitScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${READER_SETTINGS_COOKIE}=([^;]*)/);if(!m)return;var s=JSON.parse(decodeURIComponent(m[1]));var r=document.documentElement;function c(v,a,b){return typeof v==="number"&&v>=a&&v<=b?v:null}if(s.showArabic===false)r.setAttribute("${ATTR.hideArabic}","");if(s.showTranslation===false)r.setAttribute("${ATTR.hideTranslation}","");if(s.showSurahList===false)r.setAttribute("${ATTR.hideSidebar}","");if(s.showSessionPanel===false)r.setAttribute("${ATTR.hidePanel}","");if(s.arabicFont==="amiri")r.setAttribute("${ATTR.font}","amiri");var a=c(s.arabicFontSize,${FONT_SIZE_LIMITS.arabic.min},${FONT_SIZE_LIMITS.arabic.max});if(a){r.setAttribute("${ATTR.arabicSize}","");r.style.setProperty("--reader-arabic-size",a+"px")}var t=c(s.translationFontSize,${FONT_SIZE_LIMITS.translation.min},${FONT_SIZE_LIMITS.translation.max});if(t){r.setAttribute("${ATTR.translationSize}","");r.style.setProperty("--reader-translation-size",t+"px")}}catch(e){}})();`;

// ---------------------------------------------------------------------------
// A tiny external store over the cookie, for useSyncExternalStore.
// ---------------------------------------------------------------------------

const CHANGE_EVENT = "noor:reader-settings";
let cachedRaw: string | undefined;
let cachedSettings: ReaderSettings = DEFAULT_READER_SETTINGS;

function readCookieValue() {
  return document.cookie.match(new RegExp(`(?:^|; )${READER_SETTINGS_COOKIE}=([^;]*)`))?.[1];
}

/** Same object while the cookie is unchanged (useSyncExternalStore needs that). */
export function getReaderSettingsSnapshot(): ReaderSettings {
  const raw = readCookieValue();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = parseReaderSettings(raw);
  }
  return cachedSettings;
}

export function subscribeReaderSettings(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function saveReaderSettings(settings: ReaderSettings) {
  document.cookie = serializeReaderSettings(settings);
  applyReaderSettings(document.documentElement, settings);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
