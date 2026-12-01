"use client";

import { Menu } from "lucide-react";

import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { getHeaderLinks } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

export function MobileMenu({ className }: { className?: string }) {
  const text = useUiText();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label={text.nav.menu} className={className}>
          <Menu aria-hidden="true" className="size-[22px]" strokeWidth={2} />
        </Button>
      </PopoverTrigger>

      <PopoverContent className={cn("p-2", layoutClasses.popover.mobileMenu)}>
        <nav aria-label={text.nav.menu}>
          {getHeaderLinks(text).map((link) => (
            <PopoverClose asChild key={link.href}>
              <LocaleLink
                href={link.href}
                className="flex min-h-12 items-center rounded-xl px-3.5 text-base font-medium text-text no-underline hover:bg-surface-2"
              >
                {link.label}
              </LocaleLink>
            </PopoverClose>
          ))}

          <div className="mx-2 my-1.5 h-px bg-line" />

          <LanguageSwitcher variant="menu-item" />
        </nav>
      </PopoverContent>
    </Popover>
  );
}
