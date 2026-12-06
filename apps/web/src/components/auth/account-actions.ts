"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useCallback, type MouseEvent } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { withLocale } from "@/lib/locale-path";
import { loadBrowserSupabase } from "@/lib/supabase/browser";

export function displayName(user: User) {
  const meta = user.user_metadata as { full_name?: string; name?: string };
  return meta.full_name ?? meta.name ?? user.email ?? "";
}

export function avatarUrl(user: User) {
  return (user.user_metadata as { avatar_url?: string }).avatar_url ?? null;
}

/**
 * Log in and log out, shared by the account menu and the Profile page.
 *
 * Login remembers the current page so it returns there. The URL is read at
 * click time: reading it during render would stop pages from prerendering.
 */
export function useAccountActions() {
  const router = useRouter();
  const locale = useCurrentLocale();

  const handleLoginClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      const { pathname, search } = window.location;
      router.push(`${withLocale(locale, routes.login)}?next=${encodeURIComponent(pathname + search)}`);
    },
    [router, locale],
  );

  const signOut = useCallback(async () => {
    await (await loadBrowserSupabase())?.auth.signOut();
    router.refresh();
  }, [router]);

  return { handleLoginClick, signOut };
}
