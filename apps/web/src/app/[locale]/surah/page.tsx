import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { HeroSearchForm } from "@/components/home/hero-search-form";
import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { SurahSearchProvider } from "@/components/home/surah-search-context";
import { OfflineBanner } from "@/components/layout/offline-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({
    locale,
    path: routes.surahList,
    title: text.footer.allSurahs,
    description: text.seo.surahListDescription,
  });
}

export default async function SurahListPage() {
  const text = await getServerUiText();
  const surahs = await services.surahs.list(await getLocale());

  return (
    <SurahSearchProvider>
      <OfflineBanner message={text.offline.home} />

      <SiteHeader />

      <main className={cn(layoutClasses.pageContainer, "pb-[72px]")}>
        <div className="mb-10">
          <HeroSearchForm />
        </div>

        <SurahBrowser surahs={surahs} />
      </main>

      <SiteFooter />
    </SurahSearchProvider>
  );
}
