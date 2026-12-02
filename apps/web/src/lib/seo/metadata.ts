import type { Metadata } from "next";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { DEFAULT_LOCALE, withLocale } from "@/lib/locale-path";

import { absoluteUrl, SITE_NAME } from "./site-config";

export const META_DESCRIPTION_LENGTH = 160;

/**
 * The site-wide preview image (src/app/opengraph-image.tsx). Named here
 * because pages live under [locale] and a page's own openGraph replaces,
 * not merges, the parent's, so the image must be part of every set.
 */
const SHARE_IMAGE = { url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: SITE_NAME };

/** Cuts text to a search-snippet length at a word edge, with an ellipsis. */
export function truncate(value: string, length = META_DESCRIPTION_LENGTH) {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= length) return clean;
  const cut = clean.slice(0, length - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > length * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * hreflang map for one page: every locale version of `path`, plus
 * x-default (the English URL) so visitors with no matching language land
 * somewhere useful. Every version of a page gets the same map, which makes
 * the links reciprocal, as search engines require.
 */
export function alternatesFor(path: string, locales: readonly string[] = SUPPORTED_LOCALE_CODES) {
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[locale] = absoluteUrl(withLocale(locale, path));
  if (locales.includes(DEFAULT_LOCALE)) languages["x-default"] = absoluteUrl(path);
  return languages;
}

export interface PageMetadataInput {
  locale: string;
  /** The app path without a locale prefix, e.g. "/surah/al-mulk". */
  path: string;
  /** Without the brand; the layout's title template adds it. */
  title?: string;
  description?: string;
  /** Locales this page exists in, for hreflang. Default: all. */
  locales?: readonly string[];
  /** False adds `noindex, follow`: links are still followed, the page is not listed. */
  index?: boolean;
}

/**
 * Canonical, hreflang, Open Graph, Twitter and robots for one page, built
 * the same way everywhere. Server-only data: adds nothing to the client bundle.
 */
export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  locales,
  index = true,
}: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(withLocale(locale, path));
  const summary = description ? truncate(description) : undefined;

  return {
    ...(title ? { title } : {}),
    ...(summary ? { description: summary } : {}),
    alternates: {
      canonical,
      // A noindexed page should not advertise translations of itself.
      ...(index ? { languages: alternatesFor(path, locales) } : {}),
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: canonical,
      locale,
      images: [SHARE_IMAGE],
      ...(title ? { title } : {}),
      ...(summary ? { description: summary } : {}),
    },
    twitter: {
      card: "summary_large_image",
      images: [SHARE_IMAGE.url],
      ...(title ? { title } : {}),
      ...(summary ? { description: summary } : {}),
    },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
