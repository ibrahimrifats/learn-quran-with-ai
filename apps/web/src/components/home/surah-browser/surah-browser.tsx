"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import {
  buildSearchIndex,
  countByRevelation,
  filterSurahs,
  type RevelationFilter,
} from "@/lib/surah-filters";
import type { SurahSummary } from "@/types/quran";

import { ContinueReadingCard } from "../continue-reading-card";
import { SurahRow } from "./surah-row";

interface SurahBrowserProps {
  surahs: SurahSummary[];
  /** Home adds the Continue reading card. Both list all 114: plain rows render cheaply, so no paging. */
  variant?: "home" | "all";
}

/** Search, Continue reading, the Meccan/Medinan filter and the surah list (design order). */
export function SurahBrowser({ surahs, variant = "home" }: SurahBrowserProps) {
  const text = useUiText();
  const isHome = variant === "home";

  const [query, setQuery] = useState("");
  const [revelation, setRevelation] = useState<RevelationFilter>("all");

  const searchIndex = useMemo(() => buildSearchIndex(surahs), [surahs]);
  const counts = useMemo(() => countByRevelation(surahs), [surahs]);

  const filtered = useMemo(
    () => filterSurahs(surahs, { query, revelation, searchIndex }),
    [surahs, query, revelation, searchIndex],
  );

  const isSearching = query.trim().length > 0;

  const filterOptions = (["all", "meccan", "medinan"] as const).map((value) => ({
    value,
    label: (
      <>
        {text.surahs.filters[value]} <span className="tabular-nums">{counts[value]}</span>
      </>
    ),
  }));

  return (
    <div className="flex flex-col gap-4">
      <label className="flex h-11 items-center gap-2 rounded-xl bg-surface px-3 text-muted focus-within:ring-2 focus-within:ring-accent">
        <Search aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.8} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={text.hero.searchLabel}
          placeholder={text.hero.searchPlaceholder}
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-[17px] text-text outline-none placeholder:text-muted"
        />
      </label>

      {isHome && <ContinueReadingCard surahs={surahs} />}

      <SegmentedControl
        label={text.surahs.filterLabel}
        options={filterOptions}
        value={revelation}
        onChange={setRevelation}
        stretch
      />

      {isHome && <h2 className="mt-1.5 text-xl font-bold max-tablet:sr-only">{text.surahs.title}</h2>}

      {/* Announces result counts to screen readers while typing. */}
      <p aria-live="polite" className="sr-only">
        {isSearching ? text.surahs.found(filtered.length) : text.surahs.showing(filtered.length, filtered.length)}
      </p>

      {filtered.length > 0 ? (
        <div className={layoutClasses.surahList.container}>
          {filtered.map((surah) => (
            <SurahRow key={surah.number} surah={surah} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-surface px-6 py-14 text-center">
          <div className="text-xl font-semibold">{text.surahs.emptyTitle}</div>
          <p className="mt-2 text-[15px] text-muted">{text.surahs.emptyBody}</p>
        </div>
      )}

    </div>
  );
}
