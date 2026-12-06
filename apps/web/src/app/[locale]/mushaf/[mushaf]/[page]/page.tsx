import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";
import { preload } from "react-dom";

import { AppShell } from "@/components/layout/app-shell";
import { MushafPageView } from "@/components/mushaf/mushaf-page-view";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { withLocale } from "@/lib/locale-path";
import { isMushafId, mushafFontUrl, parseMushafPage } from "@/lib/mushaf/mushaf-config";
import { loadMushafPage } from "@/lib/mushaf/page-data";
import { absoluteUrl } from "@/lib/seo/site-config";

type Params = PageProps<"/[locale]/mushaf/[mushaf]/[page]">["params"];

async function resolve(params: Params) {
  const [{ mushaf, page }, locale] = await Promise.all([params, getLocale()]);
  if (!isMushafId(mushaf)) return null;
  const pageNumber = parseMushafPage(mushaf, page);
  if (!pageNumber) return null;
  const data = await loadMushafPage(mushaf, pageNumber, locale);
  return data ? { data, locale } : null;
}

/**
 * One printed mushaf page (openspec/changes/add-mushaf-page-view). Static:
 * the same HTML for everyone, prerendered for page 1 and cached after the
 * first visit for the other ~1,200 pages (ISR), like surah pages.
 */
export async function generateStaticParams() {
  return [
    { mushaf: "madani", page: "1" },
    { mushaf: "indopak", page: "1" },
  ];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/mushaf/[mushaf]/[page]">): Promise<Metadata> {
  const [resolved, text] = await Promise.all([resolve(params), getServerUiText()]);
  if (!resolved) return {};
  const { data, locale } = resolved;
  const firstSurah = Object.values(data.surahs)[0];

  return {
    title: text.mushaf.title(text.mushaf.names[data.mushaf], data.page),
    // Glyph codes are not searchable text: the surah reader is the page to index.
    robots: { index: false, follow: true },
    alternates: firstSurah ? { canonical: absoluteUrl(withLocale(locale, routes.surah(firstSurah.slug))) } : undefined,
  };
}

export default async function MushafPage({ params }: PageProps<"/[locale]/mushaf/[mushaf]/[page]">) {
  const resolved = await resolve(params);
  if (!resolved) notFound();
  const { data } = resolved;

  // The page font is what the reader waits for: start it with the HTML.
  preload(mushafFontUrl(data.mushaf, data.page), { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    <AppShell current="home">
      <MushafPageView key={`${data.mushaf}-${data.page}`} {...data} />
    </AppShell>
  );
}
