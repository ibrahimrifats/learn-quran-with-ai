"use client";

import { createContext, useCallback, useContext, useEffect, useMemo } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { LOCALE_COOKIE, replaceLocaleInPath } from "@/lib/locale-path";
import { rememberLocaleForWorker } from "@/lib/offline/locale-preference";
import type { Language } from "@/types/language";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

interface LanguageContextValue {
  languages: Language[];
  currentLanguage: Language;
  setLanguage: (code: string) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface LanguageProviderProps {
  languages: Language[];
  children: React.ReactNode;
}

export function LanguageProvider({ languages, children }: LanguageProviderProps) {
  const currentCode = useCurrentLocale();

  // The path is read at click time, not with usePathname(): reading URL data
  // during render would stop this root provider from being prerendered.
  const setLanguage = useCallback(
    (code: string) => {
      // The cookie lets proxy.ts send returning visitors to their language.
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;

      const { pathname, search, hash } = window.location;
      const knownLocales = languages.map((language) => language.code);
      const target = `${replaceLocaleInPath(pathname, code, knownLocales)}${search}${hash}`;

      // A full page load, not router.push: the in-app router can reuse a page
      // it cached in the old language (staleTimes), which left the text
      // unchanged until a manual refresh. A load always brings the new
      // <html lang/dir>, UI text and translation. Language changes are rare,
      // so the extra second is worth the certainty.
      // The worker must know the new language before the page changes, or it
      // could send "/" back to the previous one (see sw.js, localeRedirect).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load is the point (see above)
      void rememberLocaleForWorker(code).finally(() => window.location.assign(target));
    },
    [languages],
  );

  // Readers who chose a language before the worker learned it from Cache
  // Storage: copy the cookie over once per load (a few bytes, no network).
  useEffect(() => {
    const saved = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`))?.[1];
    if (saved) void rememberLocaleForWorker(decodeURIComponent(saved));
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const currentLanguage =
      languages.find((language) => language.code === currentCode) ?? languages[0];

    return { languages, currentLanguage, setLanguage };
  }, [languages, currentCode, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside <LanguageProvider>");
  }

  return context;
}
