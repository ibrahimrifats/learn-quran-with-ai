"use client";

import { useOffline } from "next/offline";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import {
  buildSearchIndex,
  countByRevelation,
  filterSurahs,
  type RevelationFilter,
} from "@/lib/surah-filters";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import { useSurahSearch } from "../surah-search-context";
import { SurahRow, surahRowGrid } from "./surah-row";

const INITIAL_VISIBLE_COUNT = 15;
const LOAD_MORE_STEP = 25;

interface SurahBrowserProps {
  surahs: SurahSummary[];
}

export function SurahBrowser({ surahs }: SurahBrowserProps) {
  const text = useUiText();
  const isOffline = useOffline();
  const { query } = useSurahSearch();

  const [revelation, setRevelation] = useState<RevelationFilter>("all");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

  const searchIndex = useMemo(() => buildSearchIndex(surahs), [surahs]);
  const counts = useMemo(() => countByRevelation(surahs), [surahs]);

  const filtered = useMemo(
    () => filterSurahs(surahs, { query, revelation, searchIndex }),
    [surahs, query, revelation, searchIndex],
  );

  const isSearching = query.trim().length > 0;
  const visibleSurahs = isSearching ? filtered : filtered.slice(0, visibleCount);
  const remainingCount = filtered.length - visibleSurahs.length;

  const summary = isSearching
    ? text.surahs.found(filtered.length)
    : text.surahs.showing(visibleSurahs.length, filtered.length);

  const handleRevelationChange = (value: RevelationFilter) => {
    setRevelation(value);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  };

  const filterOptions = (["all", "meccan", "medinan"] as const).map((value) => ({
    value,
    label: (
      <>
        {text.surahs.filters[value]}
        <span className="text-sm text-muted">{counts[value]}</span>
      </>
    ),
  }));

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-[30px] font-bold tracking-[-0.02em]">
            {text.surahs.title}
          </h2>
          <p aria-live="polite" className="mt-1.5 text-[15px] text-muted">
            {summary}
          </p>
        </div>

        <SegmentedControl
          label={text.surahs.filterLabel}
          options={filterOptions}
          value={revelation}
          onChange={handleRevelationChange}
          className="max-tablet:flex max-tablet:w-full max-tablet:*:flex-1"
        />
      </div>

      <div className="overflow-hidden rounded-3xl border border-line bg-surface">
        <div
          aria-hidden="true"
          className={cn(
            surahRowGrid,
            "hidden min-h-12 border-b border-line bg-surface-2 text-sm font-semibold tracking-[0.08em] text-muted uppercase desktop:grid",
          )}
        >
          <span>{text.surahs.columns.number}</span>
          <span>{text.surahs.columns.surah}</span>
          <span />
          <span>{text.surahs.columns.ayat}</span>
          <span>{text.surahs.columns.revealed}</span>
          <span>{text.surahs.columns.juz}</span>
          <span />
        </div>

        {visibleSurahs.map((surah) => (
          <SurahRow key={surah.number} surah={surah} isAiAvailable={!isOffline} />
        ))}

        {filtered.length === 0 && (
          <div className="px-6 py-16 text-center">
            <div className="font-heading text-xl font-semibold">{text.surahs.emptyTitle}</div>
            <p className="mt-2 text-[15px] text-muted">{text.surahs.emptyBody}</p>
          </div>
        )}
      </div>

      {remainingCount > 0 && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="ghost"
            className="min-h-12 px-6"
            onClick={() => setVisibleCount((count) => count + LOAD_MORE_STEP)}
          >
            {text.surahs.showMore(Math.min(LOAD_MORE_STEP, remainingCount))}
          </Button>
        </div>
      )}
    </>
  );
}
