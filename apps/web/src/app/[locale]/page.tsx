import { HeroSection } from "@/components/home/hero-section";
import { SURAH_LIST_ANCHOR_ID } from "@/components/home/hero-search-form";
import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { SurahSearchProvider } from "@/components/home/surah-search-context";
import { OfflineBanner } from "@/components/layout/offline-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { layoutClasses } from "@/config/layout-classes";
import { quranRepository } from "@/data/quran-repository";
import { getUiText } from "@/i18n/ui-text";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const text = getUiText();
  const surahs = await quranRepository.getSurahList();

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
