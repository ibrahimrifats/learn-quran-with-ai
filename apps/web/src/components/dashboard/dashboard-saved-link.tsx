"use client";

import { Bookmark, ChevronRight } from "lucide-react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useBookmarks } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";

/**
 * Saved ayat, from the dashboard: on phones this is the way to Saved, which
 * left the tab bar for Dashboard (maintainer, 2026-12-08). The count is read
 * from this device after hydration, so the page HTML stays the same for all.
 */
export function DashboardSavedLink() {
  const text = useUiText();
  const { items } = useBookmarks();

  return (
    <LocaleLink
      href={routes.saved}
      className="flex min-h-16 items-center gap-4 rounded-2xl bg-surface px-4 py-3 text-text no-underline transition-colors hover:bg-surface-2"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-accent">
        <Bookmark aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{text.dashboard.savedTitle}</span>
        <span className="block text-sm text-muted">{items.length > 0 ? text.saved.count(items.length) : text.dashboard.savedEmpty}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted rtl:-scale-x-100" />
    </LocaleLink>
  );
}
