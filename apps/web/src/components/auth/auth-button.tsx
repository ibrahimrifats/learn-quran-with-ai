"use client";

import type { User } from "@supabase/supabase-js";
import { BarChart3, LayoutDashboard, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CLARITY_MASK } from "@/config/analytics";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { withLocale } from "@/lib/locale-path";
import { loadBrowserSupabase } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

import { useAuthUser } from "./use-auth-user";
import { useIsAdmin } from "./use-is-admin";

function displayName(user: User) {
  const meta = user.user_metadata as { full_name?: string; name?: string };
  return meta.full_name ?? meta.name ?? user.email ?? "";
}

function avatarUrl(user: User) {
  return (user.user_metadata as { avatar_url?: string }).avatar_url ?? null;
}

/**
 * "Log in" for visitors, the Google avatar with a small menu once signed in.
 *
 * The session is read in the browser (from the auth cookie, no network
 * call), not on the server: reading cookies on the server would make every
 * page dynamic and skip the server cache, slowing down SSR for everyone.
 */
export function AuthButton({ className }: { className?: string }) {
  const text = useUiText();
  const router = useRouter();
  const locale = useCurrentLocale();
  const user = useAuthUser();
  const isAdmin = useIsAdmin(user);

  // Remember the current page, so login returns here (read at click time:
  // reading the URL during render would stop the header from prerendering).
  const handleLoginClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const { pathname, search } = window.location;
    const loginPath = withLocale(locale, routes.login);
    router.push(`${loginPath}?next=${encodeURIComponent(pathname + search)}`);
  };

  const handleSignOut = async () => {
    await (await loadBrowserSupabase())?.auth.signOut();
    router.refresh();
  };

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
  const avatar = avatarUrl(user);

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
          {avatar ? (
            // Google avatar: a tiny external image, so next/image adds nothing here.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-full object-cover" />
          ) : (
            <span aria-hidden="true" className="text-sm font-semibold">
              {name.charAt(0).toUpperCase()}
            </span>
          )}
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
          onClick={handleSignOut}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-[15px] hover:bg-surface-2"
        >
          <LogOut aria-hidden="true" className="size-4" />
          {text.auth.signOut}
        </button>
      </PopoverContent>
    </Popover>
  );
}
