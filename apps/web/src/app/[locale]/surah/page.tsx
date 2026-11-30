import type { Metadata } from "next";

import { HeroSearchForm } from "@/components/home/hero-search-form";
import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { SurahSearchProvider } from "@/components/home/surah-search-context";
import { OfflineBanner } from "@/components/layout/offline-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { layoutClasses } from "@/config/layout-classes";
import { quranRepository } from "@/data/quran-repository";
import { getUiText } from "@/i18n/ui-text";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: getUiText().footer.allSurahs,
};

export default async function SurahListPage() {
  const text = getUiText();
  const surahs = await quranRepository.getSurahList();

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
