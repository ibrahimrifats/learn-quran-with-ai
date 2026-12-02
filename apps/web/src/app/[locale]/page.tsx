import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { HeroSection } from "@/components/home/hero-section";
import { SURAH_LIST_ANCHOR_ID } from "@/components/home/hero-search-form";
import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { SurahSearchProvider } from "@/components/home/surah-search-context";
import { OfflineBanner } from "@/components/layout/offline-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { JsonLd } from "@/components/seo/json-ld";
import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { graph, organization, webApplication, website } from "@/lib/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  // No title: the layout's default title (brand + tagline) fits the home page.
  return buildPageMetadata({
    locale,
    path: routes.home,
    description: text.brand.description,
  });
}

export default async function HomePage() {
  const text = await getServerUiText();
  const surahs = await services.surahs.list(await getLocale());

  // Who we are, the site and the free app: how search and AI answers name Noor.
  const structuredData = graph(
    organization(),
    website(text.brand.description, SUPPORTED_LOCALE_CODES),
    webApplication(text.brand.description),
  );

  return (
    <SurahSearchProvider>
      <JsonLd data={structuredData} />
      <OfflineBanner message={text.offline.home} />

      <SiteHeader />

      <HeroSection />

      <main
        id={SURAH_LIST_ANCHOR_ID}
        className={cn(layoutClasses.pageContainer, "scroll-mt-4 pt-6 pb-[72px]")}
      >
        <SurahBrowser surahs={surahs} />
      </main>

      <SiteFooter />
    </SurahSearchProvider>
  );
}
