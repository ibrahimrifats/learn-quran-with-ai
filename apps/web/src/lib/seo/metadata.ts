import type { Metadata } from "next";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { SHARE_IMAGE_SIZE, SHARE_IMAGES, type ShareImageKey } from "@/config/share-images";
import { DEFAULT_LOCALE, withLocale } from "@/lib/locale-path";

import { absoluteUrl, SITE_NAME } from "./site-config";

export const META_DESCRIPTION_LENGTH = 160;

/**
 * A page's preview image (config/share-images.ts). Set on every page because
 * a page's own openGraph replaces, not merges, the parent's.
 */
export function shareImage(key: ShareImageKey) {
  const { path, alt } = SHARE_IMAGES[key];
  return { url: absoluteUrl(path), ...SHARE_IMAGE_SIZE, alt, type: "image/jpeg" };
}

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
  /** The link-preview image. Default: the home image. */
  image?: ShareImageKey;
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
  image = "home",
}: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(withLocale(locale, path));
  const preview = shareImage(image);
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
      images: [preview],
      ...(title ? { title } : {}),
      ...(summary ? { description: summary } : {}),
    },
    twitter: {
      card: "summary_large_image",
      images: [{ url: preview.url, alt: preview.alt }],
      ...(title ? { title } : {}),
      ...(summary ? { description: summary } : {}),
    },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
