import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { DashboardSavedLink } from "@/components/dashboard/dashboard-saved-link";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  // Personal, on-device numbers: nothing for search engines to index.
  return {
    ...buildPageMetadata({ locale, path: routes.dashboard, title: text.dashboard.title, description: text.dashboard.subtitle }),
    robots: { index: false },
  };
}

/** My dashboard: a main tab, and on phones the way to Saved. The numbers come from this device (DashboardView). */
export default async function DashboardPage() {
  const [text, surahs] = await Promise.all([getServerUiText(), getLocale().then((locale) => services.surahs.list(locale))]);
  // Only what a recent-activity row needs, so the client payload stays small (114 rows).
  const names = surahs.map(({ number, slug, nameTransliterated }) => ({ number, slug, nameTransliterated }));

  return (
    <AppShell current="dashboard">
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 pb-10")}>
        <PageHeader title={text.dashboard.title} subtitle={text.dashboard.subtitle} />
        <DashboardSavedLink />
        <DashboardView surahs={names} />
      </main>
    </AppShell>
  );
}
