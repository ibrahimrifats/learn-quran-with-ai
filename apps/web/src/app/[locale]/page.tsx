import { locale as getLocale } from "next/root-params";

import { HeroSection } from "@/components/home/hero-section";
import { SURAH_LIST_ANCHOR_ID } from "@/components/home/hero-search-form";
import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { SurahSearchProvider } from "@/components/home/surah-search-context";
import { OfflineBanner } from "@/components/layout/offline-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { layoutClasses } from "@/config/layout-classes";
import { quranRepository } from "@/data/quran-repository";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const text = await getServerUiText();
  const surahs = await quranRepository.getSurahList(await getLocale());

  return (
    <SurahSearchProvider>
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
