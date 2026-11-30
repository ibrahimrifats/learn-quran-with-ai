import { NoorLogo } from "@/components/brand/noor-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getUiText } from "@/i18n/ui-text";

import { HeaderNavLinks } from "./header-nav-links";
import { InstallAppPopover } from "./install-app-popover";
import { MobileMenu } from "./mobile-menu";

export function SiteHeader() {
  const text = getUiText();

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

          <Button asChild variant="ghost">
            <LocaleLink href={routes.login}>{text.nav.logIn}</LocaleLink>
          </Button>

          <MobileMenu className="tablet:hidden" />
        </div>
      </nav>
    </div>
  );
}
