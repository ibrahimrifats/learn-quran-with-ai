import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { VerseCardStudio } from "@/components/verse-cards/verse-card-studio";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({ locale, path: routes.verseCards, title: text.verseCards.title, description: text.verseCards.metaDescription });
}

/**
 * Verse cards. The same HTML for everyone (no cookies or search params on the
 * server), so it is cached like the surah pages; the chosen ayah, the
 * reader's translation and their last design are all applied in the browser.
 */
export default async function VerseCardsPage() {
  const locale = await getLocale();
  const [text, surahs, defaultTranslationId] = await Promise.all([
    getServerUiText(),
    services.surahs.list(locale),
    services.translations.defaultTranslationId(locale),
  ]);

  return (
    <AppShell current={null} footer={false}>
      <main className={cn(layoutClasses.toolPage, "flex flex-col gap-6 pb-10")}>
        <PageHeader title={text.verseCards.title} subtitle={text.verseCards.subtitle} />
        <VerseCardStudio surahs={surahs} defaultTranslationId={defaultTranslationId} />
      </main>
    </AppShell>
  );
}
