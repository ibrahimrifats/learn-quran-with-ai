import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { SavedList } from "@/components/saved/saved-list";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  // Personal, on-device content: nothing for search engines to index.
  return {
    ...buildPageMetadata({ locale, path: routes.saved, title: text.tabs.saved, description: text.saved.subtitle }),
    robots: { index: false },
  };
}

export default async function SavedPage() {
  const [text, surahs] = await Promise.all([getServerUiText(), getLocale().then((locale) => services.surahs.list(locale))]);
  // Only the fields a row needs, so the client payload stays small (114 rows).
  const names = surahs.map(({ number, slug, nameTransliterated, nameArabic }) => ({
    number,
    slug,
    nameTransliterated,
    nameArabic,
  }));

  return (
    <AppShell current="saved">
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 pb-10")}>
        <PageHeader title={text.tabs.saved} subtitle={text.saved.subtitle} />
        <SavedList surahs={names} />
      </main>
    </AppShell>
  );
}
