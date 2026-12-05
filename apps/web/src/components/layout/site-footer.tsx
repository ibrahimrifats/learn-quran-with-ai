import { OpenFeedbackButton } from "@/components/feedback/open-feedback-button";
import { NoorLogo } from "@/components/brand/noor-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleLink } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { getFooterGroups } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

import { CONTACT_EMAIL } from "@/config/project";

import { CopyrightYear } from "./copyright-year";

const FOOTER_LINK = "flex min-h-9 items-center text-[15px] text-text no-underline hover:text-accent";

export async function SiteFooter() {
  const text = await getServerUiText();

  return (
    <footer className="border-t border-line bg-surface">
      <div className={cn(layoutClasses.pageContainer, "pt-14 pb-8")}>
        <div className={cn("grid gap-x-8 gap-y-10", layoutClasses.footer.grid)}>
          <div className="col-span-full desktop:col-span-1">
            <NoorLogo />

            <p className="mt-4 mb-5 max-w-[320px] text-[15px] leading-relaxed text-muted">
              {text.brand.description}
            </p>

            <LanguageSwitcher />
          </div>

          {getFooterGroups(text).map((group, groupIndex, groups) => (
            <nav key={group.title} aria-label={group.title}>
              <h3 className="mb-3 text-sm font-semibold tracking-[0.08em] text-muted uppercase">
                {group.title}
              </h3>

              {group.links.map((link) =>
                // mailto: links (Contact) must not get the /{locale} prefix.
                link.href.startsWith("mailto:") ? (
                  <a key={link.label} href={link.href} className={FOOTER_LINK}>
                    {link.label}
                  </a>
                ) : (
                  <LocaleLink key={link.label} href={link.href} className={FOOTER_LINK}>
                    {link.label}
                  </LocaleLink>
                ),
              )}

              {groupIndex === groups.length - 1 && (
                <OpenFeedbackButton className="text-[15px] text-text hover:text-accent" />
              )}
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-6 text-sm text-muted">
          <CopyrightYear />
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-muted no-underline hover:text-accent">
            {CONTACT_EMAIL}
          </a>
          <span>{text.footer.madeFor}</span>
        </div>
      </div>
    </footer>
  );
}
