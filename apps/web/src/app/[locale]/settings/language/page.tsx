import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { LanguageOptions } from "@/components/language-options";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return {
    ...buildPageMetadata({ locale, path: routes.languages, title: text.settingsPage.language, description: text.language.label }),
    robots: { index: false },
  };
}

/** Settings › Language: the full list on its own page (the design's sub-screen). */
export default async function LanguageSettingsPage() {
  const text = await getServerUiText();

  return (
    <AppShell current="settings">
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-4 pb-10")}>
        <PageHeader
          title={text.settingsPage.language}
          back={{ href: routes.settings, label: text.tabs.settings }}
        />

        <div className="rounded-2xl bg-surface p-2">
          <LanguageOptions />
        </div>
      </main>
    </AppShell>
  );
}
