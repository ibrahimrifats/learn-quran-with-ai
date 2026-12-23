import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { HeroSection, SURAH_LIST_ANCHOR_ID } from "@/components/home/hero-section";
import { RamadanHomeCard } from "@/components/ramadan/ramadan-home-card";
import { AppShell } from "@/components/layout/app-shell";
import { SiteHeader } from "@/components/layout/site-header";
import { JsonLd } from "@/components/seo/json-ld";
import { APP_STORE_URL, PLAY_STORE_PACKAGE, playStoreUrl } from "@/config/app-stores";
import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { graph, mobileApplications, organization, webApplication, website } from "@/lib/seo/json-ld";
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
  const locale = await getLocale();
  const [text, surahs, defaultTranslationId] = await Promise.all([
    getServerUiText(),
    services.surahs.list(locale),
    services.translations.defaultTranslationId(locale),
  ]);

  // Who we are, the site and the free app: how search and AI answers name Noor.
  const structuredData = graph(
    organization(),
    website(text.brand.description, SUPPORTED_LOCALE_CODES),
    webApplication(text.brand.description),
    ...mobileApplications(text.brand.description, { appStoreUrl: APP_STORE_URL, playStoreUrl: playStoreUrl(PLAY_STORE_PACKAGE) }),
  );

  return (
    <AppShell current="home" flush>
      <JsonLd data={structuredData} />

      <div className={layoutClasses.home.heroWrap}>
        <HeroSection>
          <SiteHeader />
        </HeroSection>
      </div>
      <div className={layoutClasses.home.appHeader}>
        <SiteHeader />
      </div>

      <main id={SURAH_LIST_ANCHOR_ID} className={cn(layoutClasses.listPage, "flex scroll-mt-4 flex-col gap-4 pt-2 pb-10")}>
        <RamadanHomeCard />
        <SurahBrowser surahs={surahs} defaultTranslationId={defaultTranslationId} />
      </main>
    </AppShell>
  );
}
