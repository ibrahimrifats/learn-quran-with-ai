import { AuthButton } from "@/components/auth/auth-button";
import { NoorLogo } from "@/components/brand/noor-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleLink } from "@/components/navigation/locale-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { layoutClasses } from "@/config/layout-classes";
import { APP_TABS, TAB_HREFS } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";

import { InstallAppPopover } from "./install-app-popover";

/**
 * Home page top bar: the logo, then Install, language, theme and account,
 * so first-time visitors find them right away. Home has no sidebar, so on
 * tablet and desktop the section links live here too (phones keep the tab bar).
 */
export async function SiteHeader() {
  const text = await getServerUiText();

  return (
    <div className={layoutClasses.pageContainer}>
      <nav aria-label={text.nav.mainLabel} className="flex items-center justify-between gap-3 py-4">
        <NoorLogo hideNameOnMobile />

        <div className="flex items-center gap-1 max-tablet:hidden">
          {APP_TABS.filter((tab) => tab !== "home").map((tab) => (
            <LocaleLink
              key={tab}
              href={TAB_HREFS[tab]}
              className="rounded-full px-3.5 py-2 text-[15px] font-medium text-muted no-underline hover:text-text"
            >
              {text.tabs[tab]}
            </LocaleLink>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <InstallAppPopover />
          <LanguageSwitcher compact />
          <ThemeToggle />
          <AuthButton />
        </div>
      </nav>
    </div>
  );
}
