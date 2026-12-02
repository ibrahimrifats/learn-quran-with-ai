"use client";

import { useEffect, useRef } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

/** Only what the list shows: 114 small objects keep every surah page light. */
export type SidebarSurah = Pick<SurahSummary, "number" | "slug" | "nameTransliterated">;

interface SurahSidebarProps {
  surahs: SidebarSurah[];
  currentNumber: number;
  className?: string;
}

/**
 * All 114 surahs beside the reader on tablet and desktop, for quick jumps.
 * Hidden on phones, where the top bar's previous/next buttons and the home
 * list do this job without taking reading space.
 *
 * It sits on the inline-start side, so it moves to the right in RTL
 * languages automatically.
 */
export function SurahSidebar({ surahs, currentNumber, className }: SurahSidebarProps) {
  const text = useUiText();
  const listRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLAnchorElement>(null);

  // Bring the current surah into view inside the list only. scrollIntoView
  // would also scroll the page, so the list's own scrollTop is set instead.
  useEffect(() => {
    const list = listRef.current;
    const current = currentRef.current;
    if (!list || !current) return;
    list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.clientHeight / 2;
  }, [currentNumber]);

  return (
    <nav aria-label={text.sidebar.label} className={cn("reader-sidebar", layoutClasses.reader.sidebar, className)}>
      <div ref={listRef} className="relative h-full overflow-y-auto overscroll-contain py-3 pe-2">
        <ul className="flex flex-col gap-0.5">
          {surahs.map((surah) => {
            const isCurrent = surah.number === currentNumber;

            return (
              <li key={surah.number}>
                <LocaleLink
                  ref={isCurrent ? currentRef : undefined}
                  href={routes.surah(surah.slug)}
                  prefetch={false}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-2 rounded-xl px-3 text-[15px] no-underline transition-colors",
                    isCurrent
                      ? "bg-surface-2 font-semibold text-text"
                      : "text-muted hover:bg-surface-2 hover:text-text",
                  )}
                >
                  {/* dir="ltr": in RTL pages "1." would otherwise display as ".1". */}
                  <span dir="ltr" className="w-7 shrink-0 text-start text-sm tabular-nums">
                    {surah.number}.
                  </span>
                  <span dir="auto" className="truncate">
                    {surah.nameTransliterated}
                  </span>
                </LocaleLink>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
