"use client";

import { LayoutDashboard, UserRound } from "lucide-react";
import Link from "next/link";

import { displayName, useAccountActions } from "@/components/auth/account-actions";
import { useAuthUser } from "@/components/auth/use-auth-user";
import { useIsAdmin } from "@/components/auth/use-is-admin";
import { UserAvatar } from "@/components/auth/user-avatar";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { CLARITY_MASK } from "@/config/analytics";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";

const cardClass = "flex items-center gap-4 rounded-2xl bg-surface p-4";

/**
 * The top of the Profile page: who is signed in, or a way to log in. Read in
 * the browser like the account menu, so the page HTML stays the same for
 * everyone (the server shows the logged-out card first).
 */
export function ProfileCard() {
  const text = useUiText();
  const user = useAuthUser();
  const isAdmin = useIsAdmin(user);
  const { handleLoginClick, signOut } = useAccountActions();

  if (!user) {
    return (
      <section className={cardClass}>
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
          <UserRound className="size-7" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold">{text.auth.title}</p>
          <p className="text-sm text-muted">{text.settingsPage.signInHint}</p>
        </div>
        <Button asChild variant="fill" className="shrink-0">
          <LocaleLink href={routes.login} onClick={handleLoginClick}>
            {text.nav.logIn}
          </LocaleLink>
        </Button>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-surface p-4">
      <div className="flex items-center gap-4">
        <UserAvatar user={user} className="size-14 text-xl" />
        <div className="min-w-0 flex-1" {...CLARITY_MASK}>
          <p className="truncate text-[17px] font-semibold">{displayName(user)}</p>
          {user.email && <p className="truncate text-sm text-muted">{user.email}</p>}
        </div>
        <Button variant="ghost" className="shrink-0" onClick={signOut}>
          {text.auth.signOut}
        </Button>
      </div>

      {isAdmin && (
        // English-only operator page outside the locale routes, so a plain link.
        <Link href="/admin-dashboard" className="flex min-h-11 items-center gap-3 rounded-xl px-1 text-[15px] text-accent no-underline">
          <LayoutDashboard aria-hidden="true" className="size-4" />
          {text.auth.dashboard}
        </Link>
      )}
    </section>
  );
}
