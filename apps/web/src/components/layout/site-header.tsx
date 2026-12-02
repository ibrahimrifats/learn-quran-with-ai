import { AuthButton } from "@/components/auth/auth-button";
import { NoorLogo } from "@/components/brand/noor-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { layoutClasses } from "@/config/layout-classes";
import { getServerUiText } from "@/i18n/ui-text/server";

import { HeaderNavLinks } from "./header-nav-links";
import { InstallAppPopover } from "./install-app-popover";
import { MobileMenu } from "./mobile-menu";

export async function SiteHeader() {
  const text = await getServerUiText();

  return (
    <div className={layoutClasses.pageContainer}>
      <nav
        aria-label={text.nav.mainLabel}
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4"
      >
        <NoorLogo hideNameOnMobile />

        <HeaderNavLinks className="max-tablet:hidden" />

        <div className="flex items-center gap-2">
          <InstallAppPopover />

          <LanguageSwitcher className="max-tablet:hidden" />

          <ThemeToggle />

          <AuthButton />

          <MobileMenu className="tablet:hidden" />
        </div>
      </nav>
    </div>
  );
}
