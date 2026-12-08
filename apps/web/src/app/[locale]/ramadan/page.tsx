import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { RamadanApp } from "@/components/ramadan/ramadan-app";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({ locale, path: routes.ramadan, title: text.ramadan.title, description: text.ramadan.metaDescription });
}

/** Ramadan khatm planner: a static shell; the plan lives on the reader's device. */
export default async function RamadanPage() {
  const locale = await getLocale();
  const [text, surahs, defaultTranslationId] = await Promise.all([
    getServerUiText(),
    services.surahs.list(locale),
    services.translations.defaultTranslationId(locale),
  ]);
  // Only what the planner needs per surah, so the client payload stays small.
  const names = surahs.map(({ number, slug, nameTransliterated, nameArabic }) => ({ number, slug, nameTransliterated, nameArabic }));

  return (
    <AppShell current={null}>
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 pb-10")}>
        <PageHeader title={text.ramadan.title} />
        <RamadanApp surahs={names} defaultTranslationId={defaultTranslationId} />
      </main>
    </AppShell>
  );
}
