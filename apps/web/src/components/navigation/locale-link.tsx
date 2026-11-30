"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentProps } from "react";

import { DEFAULT_LOCALE, withLocale } from "@/lib/locale-path";

const LocaleContext = createContext(DEFAULT_LOCALE);

/**
 * The root layout fills this from `next/root-params`. Reading the locale
 * from context (not useParams) keeps it out of "URL data", so every
 * language's page shell can still be prerendered.
 */
export function LocaleProvider({ locale, children }: { locale: string; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useCurrentLocale() {
  return useContext(LocaleContext);
}

type LocaleLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

/**
 * Drop-in for next/link that keeps the visitor in their language: app paths
 * get the current `/{locale}` prefix, so components never pass locale around.
 */
export function LocaleLink({ href, ...props }: LocaleLinkProps) {
  const locale = useCurrentLocale();

  return <Link href={withLocale(locale, href)} {...props} />;
}
