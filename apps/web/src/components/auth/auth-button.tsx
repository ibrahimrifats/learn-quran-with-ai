"use client";

import { BarChart3, LayoutDashboard, LogOut } from "lucide-react";
import Link from "next/link";

import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CLARITY_MASK } from "@/config/analytics";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

import { displayName, useAccountActions } from "./account-actions";
import { useAuthUser } from "./use-auth-user";
import { useIsAdmin } from "./use-is-admin";
import { UserAvatar } from "./user-avatar";

/**
 * "Log in" for visitors, the Google avatar with a small menu once signed in.
 *
 * The session is read in the browser (from the auth cookie, no network
 * call), not on the server: reading cookies on the server would make every
 * page dynamic and skip the server cache, slowing down SSR for everyone.
 */
export function AuthButton({ className }: { className?: string }) {
  const text = useUiText();
  const user = useAuthUser();
  const isAdmin = useIsAdmin(user);
  const { handleLoginClick, signOut } = useAccountActions();

  if (!user) {
    return (
      <Button asChild variant="ghost" className={className}>
        <LocaleLink href={routes.login} onClick={handleLoginClick}>
          {text.nav.logIn}
        </LocaleLink>
      </Button>
    );
  }

  const name = displayName(user);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="icon"
          size="icon"
          aria-label={text.auth.accountLabel(name)}
          className={cn("overflow-hidden", className)}
          {...CLARITY_MASK}
        >
          <UserAvatar user={user} className="size-full text-sm" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className={cn("p-2", layoutClasses.popover.account)}>
        <div className="px-3 py-2" {...CLARITY_MASK}>
          <p className="truncate text-[15px] font-semibold">{name}</p>
          {user.email && <p className="truncate text-sm text-muted">{text.auth.signedInAs(user.email)}</p>}
        </div>

        <LocaleLink
          href={routes.dashboard}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-[15px] text-text no-underline hover:bg-surface-2"
        >
          <BarChart3 aria-hidden="true" className="size-4" />
          {text.auth.myDashboard}
        </LocaleLink>

        {isAdmin && (
          // English-only operator page outside the locale routes, so a plain link.
          <Link
            href="/admin-dashboard"
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-[15px] text-text no-underline hover:bg-surface-2"
          >
            <LayoutDashboard aria-hidden="true" className="size-4" />
            {text.auth.dashboard}
          </Link>
        )}

        <button
          type="button"
          onClick={signOut}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-[15px] hover:bg-surface-2"
        >
          <LogOut aria-hidden="true" className="size-4" />
          {text.auth.signOut}
        </button>
      </PopoverContent>
    </Popover>
  );
}
