"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { withLocale } from "@/lib/locale-path";
import { buildSearchIndex, filterSurahs, type RevelationFilter } from "@/lib/surah-filters";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

export type SidebarSurah = SurahSummary;

interface SurahSidebarProps {
  surahs: SidebarSurah[];
  currentNumber: number;
  className?: string;
}

/**
 * The reader's surah list on tablet and desktop (iPad design): title with
 * "All 114", search, Meccan/Medinan filter and 56px rows. It sits on the
 * inline-start side, so it moves to the right in RTL languages.
 */
export function SurahSidebar({ surahs, currentNumber, className }: SurahSidebarProps) {
  const text = useUiText();
  const listRef = useRef<HTMLUListElement>(null);
  const currentRef = useRef<HTMLAnchorElement>(null);

  const [query, setQuery] = useState("");
  const [revelation, setRevelation] = useState<RevelationFilter>("all");

  const searchIndex = useMemo(() => buildSearchIndex(surahs), [surahs]);
  const visible = useMemo(
    () => filterSurahs(surahs, { query, revelation, searchIndex }),
    [surahs, query, revelation, searchIndex],
  );

  // Bring the current surah into view inside the list only. scrollIntoView
  // would also scroll the page, so the list's own scrollTop is set instead.
  useEffect(() => {
    const list = listRef.current;
    const current = currentRef.current;
    if (!list || !current) return;
    list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.clientHeight / 2;
  }, [currentNumber]);

  // The 114 rows don't prefetch when they scroll into view (that would fetch
  // every surah). They prefetch on intent instead: a pointer resting on a row
  // or keyboard focus, usually 100–300 ms before the click lands.
  const router = useRouter();
  const locale = useCurrentLocale();
  const prefetchedRef = useRef(new Set<string>());
  const prefetchSurah = useCallback(
    (slug: string) => {
      const href = withLocale(locale, routes.surah(slug));
      if (prefetchedRef.current.has(href)) return;
      prefetchedRef.current.add(href);
      router.prefetch(href);
    },
    [locale, router],
  );

  const filterOptions = (["all", "meccan", "medinan"] as const).map((value) => ({
    value,
    label: text.surahs.filters[value],
  }));

  return (
    <aside
      aria-label={text.sidebar.label}
      className={cn("reader-sidebar flex flex-col gap-2.5 px-2.5 pt-5", layoutClasses.reader.sidebar, className)}
    >
      <div className="flex items-center justify-between px-1.5">
        <h2 className="text-[22px] font-bold">{text.surahs.title}</h2>
        <LocaleLink
          href={routes.surahList}
          className="flex min-h-11 items-center text-sm font-semibold text-accent no-underline"
        >
          {text.footer.allSurahs}
        </LocaleLink>
      </div>

      <label className="mx-1 flex h-10 items-center gap-2 rounded-[10px] bg-surface px-2.5 text-muted focus-within:ring-2 focus-within:ring-accent">
        <Search aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={text.hero.searchLabel}
          placeholder={text.hero.searchLabel}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-muted"
        />
      </label>

      <SegmentedControl
        label={text.surahs.filterLabel}
        options={filterOptions}
        value={revelation}
        onChange={setRevelation}
        stretch
        className="mx-1 [&>button]:h-8 [&>button]:text-xs"
      />

      <ul ref={listRef} className="relative -mx-2.5 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2.5 pb-4">
        {visible.map((surah) => {
          const isCurrent = surah.number === currentNumber;
          const place = text.surahs.filters[surah.revelationPlace];

          return (
            <li key={surah.number}>
              <LocaleLink
                ref={isCurrent ? currentRef : undefined}
                href={routes.surah(surah.slug)}
                prefetch={false}
                onPointerEnter={isCurrent ? undefined : () => prefetchSurah(surah.slug)}
                onFocus={isCurrent ? undefined : () => prefetchSurah(surah.slug)}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex min-h-14 items-center gap-2.5 rounded-xl px-3 no-underline transition-colors",
                  isCurrent ? "bg-tint" : "hover:bg-surface",
                )}
              >
                <span className={cn("w-6 shrink-0 text-[13px] font-semibold tabular-nums", isCurrent ? "text-accent" : "text-muted")}>
                  {surah.number}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span dir="auto" className={cn("truncate text-[15px] font-semibold", isCurrent ? "text-accent" : "text-text")}>
                    {surah.nameTransliterated}
                  </span>
                  <span className="truncate text-xs text-muted">
                    {surah.ayahCount} {text.surahs.ayatUnit} · {place}
                  </span>
                </span>
                <span lang="ar" dir="rtl" className="shrink-0 font-quran text-[19px] leading-none text-text">
                  {surah.nameArabic}
                </span>
              </LocaleLink>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
