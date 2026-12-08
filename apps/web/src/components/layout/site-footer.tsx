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
                <OpenFeedbackButton
                  showIcon
                  iconClassName="text-[#1B1030]"
                  className="mt-3 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-white/70 px-4 py-2 text-sm font-semibold text-[#1B1030] shadow-[0_10px_24px_rgba(20,8,50,0.28),inset_0_1px_0_rgba(255,255,255,0.85)] transition-transform hover:brightness-[1.03] active:scale-[0.97] [background:radial-gradient(90%_160%_at_0%_0%,#C9B8FF_0%,rgba(201,184,255,0)_62%),radial-gradient(70%_150%_at_55%_120%,#FFFFFF_0%,rgba(255,255,255,0)_70%),radial-gradient(80%_170%_at_100%_0%,#FFD28A_0%,rgba(255,210,138,0)_60%),radial-gradient(70%_140%_at_100%_100%,#FFA977_0%,rgba(255,169,119,0)_65%),#F7F3FF]"
                />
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
