import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileCard } from "@/components/settings/profile-card";
import { ProfileDashboard } from "@/components/settings/profile-dashboard";
import { SettingsList } from "@/components/settings/settings-list";
import { ListGroup, ListLinkRow } from "@/components/ui/list-group";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return {
    ...buildPageMetadata({ locale, path: routes.settings, title: text.tabs.settings, description: text.settingsPage.storageNote }),
    robots: { index: false },
  };
}

/**
 * The Profile tab on phones, Settings on wider screens: the same page. First
 * who you are (or log in), then your dashboard, then every setting. The
 * interactive parts are client islands; the "More" links stay
 * server-rendered. Only pages that exist are linked (About, Contact, Terms
 * and Blog have no route yet).
 */
export default async function SettingsPage() {
  const text = await getServerUiText();

  return (
    <AppShell current="settings">
      <main className={cn(layoutClasses.appPage, "flex flex-col gap-6 pb-10")}>
        {/* Named after the tab that opened it: Profile in the phone tab bar, Settings in the side navigation. */}
        <PageHeader
          title={
            <>
              <span className="tablet:hidden">{text.tabs.profile}</span>
              <span className="max-tablet:hidden">{text.tabs.settings}</span>
            </>
          }
        />

        <ProfileCard />
        <ProfileDashboard />
        <SettingsList />

        <ListGroup title={text.settingsPage.more}>
          <ListLinkRow href={routes.faq} label={text.footer.faq} />
          <ListLinkRow href={routes.privacy} label={text.footer.privacy} />
        </ListGroup>

        <p className="px-4 text-sm text-muted">{text.settingsPage.storageNote}</p>
      </main>
    </AppShell>
  );
}
