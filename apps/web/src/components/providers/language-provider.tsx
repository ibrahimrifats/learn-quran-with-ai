"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { LOCALE_COOKIE, replaceLocaleInPath } from "@/lib/locale-path";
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
  const router = useRouter();
  const currentCode = useCurrentLocale();

  // The path is read at click time, not with usePathname(): reading URL data
  // during render would stop this root provider from being prerendered.
  const setLanguage = useCallback(
    (code: string) => {
      // The cookie lets proxy.ts send returning visitors to their language.
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;

      const { pathname, search, hash } = window.location;
      const knownLocales = languages.map((language) => language.code);

      router.push(`${replaceLocaleInPath(pathname, code, knownLocales)}${search}${hash}`);
    },
    [languages, router],
  );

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
