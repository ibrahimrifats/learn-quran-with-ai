export const DEFAULT_LOCALE = "en";

export const LOCALE_COOKIE = "NEXT_LOCALE";

const EXTERNAL_OR_ANCHOR = /^(?:[a-z][a-z\d+\-.]*:|\/\/|#|\?)/i;

/**
 * Turns an app path into its public URL. English (the default) has no
 * prefix, so "/surah/al-fatihah" stays as is, while Bengali becomes
 * "/bn/surah/al-fatihah". One clean URL per page avoids duplicate content.
 */
export function withLocale(locale: string, href: string) {
  if (EXTERNAL_OR_ANCHOR.test(href)) return href;

  const path = href.startsWith("/") ? href : `/${href}`;
  if (locale === DEFAULT_LOCALE) return path;

  if (path === "/") return `/${locale}`;
  if (path.startsWith("/#") || path.startsWith("/?")) return `/${locale}${path.slice(1)}`;

  return `/${locale}${path}`;
}

/**
 * Removes a leading locale segment, if any: "/bn/surah/x" → "/surah/x",
 * "/surah/x" → "/surah/x". `knownLocales` is needed because an English URL
 * has no prefix, so the first segment may be a real page name.
 */
export function stripLocale(pathname: string, knownLocales: string[]) {
  const [, firstSegment = "", ...rest] = pathname.split("/");
  if (!knownLocales.includes(firstSegment)) return pathname || "/";

  return `/${rest.join("/")}`;
}

export function replaceLocaleInPath(pathname: string, nextLocale: string, knownLocales: string[]) {
  return withLocale(nextLocale, stripLocale(pathname, knownLocales));
}
