import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

interface ContentPageProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Shared frame for text pages (FAQ, privacy policy, later about/terms).
 * They are reached from Settings › More, so that tab is marked current.
 */
export async function ContentPage({ title, subtitle, children }: ContentPageProps) {
  const text = await getServerUiText();

  return (
    <AppShell current="settings">
      <main className={cn(layoutClasses.appPage, "flex-1 pb-16")}>
        <article>
          <PageHeader title={title} subtitle={subtitle} back={{ href: routes.settings, label: text.tabs.settings }} />
          <div className="mt-8">{children}</div>
        </article>
      </main>
    </AppShell>
  );
}
