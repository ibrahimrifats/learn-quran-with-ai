"use client";

import { useMemo, useState, useTransition } from "react";

import { QuranSearch } from "@/components/search/quran-search";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { countByRevelation, type RevelationFilter } from "@/lib/surah-filters";
import type { SurahSummary } from "@/types/quran";

import { ContinueReadingCard } from "../continue-reading/continue-reading-card";
import { SurahRow } from "./surah-row";

interface SurahBrowserProps {
  surahs: SurahSummary[];
  /** The page language's default translation, for the search's ayah preview. */
  defaultTranslationId: string;
  /** Home adds the Continue reading card. Both list all 114: plain rows render cheaply, so no paging. */
  variant?: "home" | "all";
}

/** Search, Continue reading, the Meccan/Medinan filter and the surah list (design order). */
export function SurahBrowser({ surahs, defaultTranslationId, variant = "home" }: SurahBrowserProps) {
  const text = useUiText();
  const isHome = variant === "home";

  const [revelation, setRevelation] = useState<RevelationFilter>("all");
  const [, startTransition] = useTransition();
  const counts = useMemo(() => countByRevelation(surahs), [surahs]);

  // Search has its own results panel now, so the list below only filters by place.
  const visible = useMemo(
    () => (revelation === "all" ? surahs : surahs.filter((surah) => surah.revelationPlace === revelation)),
    [surahs, revelation],
  );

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
      {/* Tablet+: the dropdown opens over the cards below. Not on phones: a
          stacking context here would trap the full-screen sheet under the tab bar. */}
      <div className="tablet:relative tablet:z-30">
        <QuranSearch surahs={surahs} defaultTranslationId={defaultTranslationId} />
      </div>

      {isHome && <ContinueReadingCard surahs={surahs} />}

      <SegmentedControl
        label={text.surahs.filterLabel}
        options={filterOptions}
        value={revelation}
        onChange={(next) => startTransition(() => setRevelation(next))}
        stretch
      />

      {isHome && <h2 className="mt-1.5 text-xl font-bold max-tablet:sr-only">{text.surahs.title}</h2>}

      <div className={layoutClasses.surahList.container}>
        {visible.map((surah) => (
          <SurahRow key={surah.number} surah={surah} />
        ))}
      </div>
    </div>
  );
}
