"use client";

import { Bookmark, Download, GraduationCap, House, LayoutDashboard, SlidersHorizontal, UserRound, type LucideIcon } from "lucide-react";

import { AuthButton } from "@/components/auth/auth-button";
import { useAuthUser } from "@/components/auth/use-auth-user";
import { UserAvatar } from "@/components/auth/user-avatar";
import { NoorLogo } from "@/components/brand/noor-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LocaleLink } from "@/components/navigation/locale-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_TABS, PHONE_TABS, phoneTabFor, TAB_HREFS, type AppTab } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

import { InstallAppPopover } from "./install-app-popover";

const TAB_ICONS: Record<AppTab, LucideIcon> = {
  home: House,
  learn: GraduationCap,
  dashboard: LayoutDashboard,
  saved: Bookmark,
  settings: SlidersHorizontal,
};

interface NavProps {
  /** The section this page belongs to; passed by the page so no URL is read (pages stay static). */
  current: AppTab | null;
  className?: string;
}

/**
 * Phones: the bottom tab bar (design, 390 px). Hidden while a recitation take runs.
 * The last tab is "Profile" here: the same page as Settings, opening with the
 * account, so it shows the signed-in photo (from the shared session store, no extra request).
 * Four tabs only: Saved is reached from Dashboard on phones (PHONE_TABS).
 */
export function TabBar({ current, className }: NavProps) {
  const text = useUiText();
  const user = useAuthUser();

  return (
    <nav
      aria-label={text.nav.mainLabel}
      className={cn(
        "app-tab-bar fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface/95 px-2 pt-1 pb-[calc(8px+env(safe-area-inset-bottom))] backdrop-blur-md",
        className,
      )}
    >
      {PHONE_TABS.map((tab) => {
        const Icon = TAB_ICONS[tab];
        const isCurrent = tab === phoneTabFor(current);

        return (
          <LocaleLink
            key={tab}
            href={TAB_HREFS[tab]}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "flex h-13 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium no-underline",
              isCurrent ? "text-accent" : "text-muted",
            )}
          >
            {tab !== "settings" ? (
              <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.8} />
            ) : user ? (
              <UserAvatar user={user} className={cn("size-6 text-[11px]", isCurrent && "ring-2 ring-accent")} />
            ) : (
              <UserRound aria-hidden="true" className="size-5.5" strokeWidth={1.8} />
            )}
            <span>{tab === "settings" ? text.tabs.profile : text.tabs[tab]}</span>
          </LocaleLink>
        );
      })}
    </nav>
  );
}

/**
 * Tablet and desktop: the left sidebar (iPad design). `rail` is the 76 px
 * icon column the reader uses, so the surah list fits beside it.
 */
export function SideNav({ current, rail = false, className }: NavProps & { rail?: boolean }) {
  const text = useUiText();

  return (
    <nav
      aria-label={text.nav.mainLabel}
      className={cn(
        "sticky top-0 flex h-dvh shrink-0 flex-col border-e border-line",
        rail ? "w-19 items-center gap-1.5 bg-surface px-2 py-5" : "w-55 gap-1 px-3.5 py-8",
        className,
      )}
    >
      {!rail && <NoorLogo compact className="mb-4 px-3.5" />}

      {APP_TABS.map((tab) => {
        const Icon = TAB_ICONS[tab];
        const isCurrent = tab === current;

        return (
          <LocaleLink
            key={tab}
            href={TAB_HREFS[tab]}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "flex font-semibold no-underline transition-colors",
              rail ? "w-15 justify-center py-2 text-[11px]" : "h-12 items-center px-3.5 text-base",
              isCurrent ? "text-accent" : "text-muted hover:text-text",
            )}
          >
            {/* Active: icon and name in the accent colour with a line right under them. */}
            <span
              className={cn(
                "flex border-b-2 pb-1",
                rail ? "flex-col items-center gap-0.75" : "items-center gap-3",
                isCurrent ? "border-accent" : "border-transparent",
              )}
            >
              <Icon aria-hidden="true" className={rail ? "size-5.5" : "size-5"} strokeWidth={isCurrent ? 2.2 : 1.8} />
              <span>{text.tabs[tab]}</span>
            </span>
          </LocaleLink>
        );
      })}

      {/* Quick controls stay one click away on wide screens; phones reach them in Settings. */}
      <div className={cn("mt-auto flex gap-2", rail ? "flex-col items-center" : "flex-wrap items-center px-1.5")}>
        <LanguageSwitcher iconOnly={rail} />
        <ThemeToggle />
        {/* The rail is 76 px wide: icon with the label under it, like the tabs. */}
        <InstallAppPopover
          trigger={
            rail ? (
              <button
                type="button"
                aria-label={text.nav.installLabel}
                className="flex w-15 flex-col items-center gap-0.75 py-2 text-[11px] font-semibold text-muted hover:text-text"
              >
                <Download aria-hidden="true" className="size-5" strokeWidth={1.8} />
                <span aria-hidden="true">{text.nav.install}</span>
              </button>
            ) : undefined
          }
        />
        <AuthButton />
      </div>
    </nav>
  );
}
