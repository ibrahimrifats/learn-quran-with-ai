import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { SurahBrowser } from "@/components/home/surah-browser/surah-browser";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { countByRevelation } from "@/lib/surah-filters";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({
    locale,
    path: routes.surahList,
    title: text.footer.allSurahs,
    description: text.seo.surahListDescription,
    image: "surah",
  });
}

export default async function SurahListPage() {
  const locale = await getLocale();
  const [text, surahs, defaultTranslationId] = await Promise.all([
    getServerUiText(),
    services.surahs.list(locale),
    services.translations.defaultTranslationId(locale),
  ]);
  const counts = countByRevelation(surahs);

  return (
    <AppShell current="home" footer={false}>
      <main className={cn(layoutClasses.listPage, "flex flex-col gap-4 pb-10")}>
        <PageHeader
          title={text.footer.allSurahs}
          subtitle={text.home.allSurahsSummary(counts.all, counts.meccan, counts.medinan)}
          back={{ href: routes.home, label: text.tabs.home }}
        />

        <SurahBrowser surahs={surahs} defaultTranslationId={defaultTranslationId} variant="all" />
      </main>
    </AppShell>
  );
}
