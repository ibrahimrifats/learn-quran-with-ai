"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { getHeaderLinks } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { withLocale } from "@/lib/locale-path";
import { cn } from "@/lib/utils";

interface NavLinkListProps {
  activePath: string | null;
  className?: string;
}

function NavLinkList({ activePath, className }: NavLinkListProps) {
  const locale = useCurrentLocale();
  const headerLinks = getHeaderLinks(useUiText());

  return (
    <div className={cn("flex gap-1", className)}>
      {headerLinks.map((link) => {
        const isActive = activePath === withLocale(locale, link.href);

        return (
          <LocaleLink
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex h-10 items-center rounded-full px-4 text-[15px] font-medium text-muted no-underline transition-colors duration-200 hover:glass-hover hover:text-text",
              isActive && "text-text",
            )}
          >
            {link.label}
          </LocaleLink>
        );
      })}
    </div>
  );
}

function ActiveNavLinkList({ className }: { className?: string }) {
  const pathname = usePathname();
  return <NavLinkList activePath={pathname} className={className} />;
}

/**
 * The links render in the static shell; only the "active" highlight waits
 * for the URL, which is runtime data under Cache Components.
 */
export function HeaderNavLinks({ className }: { className?: string }) {
  return (
    <Suspense fallback={<NavLinkList activePath={null} className={className} />}>
      <ActiveNavLinkList className={className} />
    </Suspense>
  );
}
