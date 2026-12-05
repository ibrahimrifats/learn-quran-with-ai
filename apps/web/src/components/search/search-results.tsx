"use client";

import { BookOpen, ChevronRight, Sparkle } from "lucide-react";
import { useState } from "react";

import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import type { VerseRef } from "@/lib/search/juz";
import { findMatch, type SearchResults as Results } from "@/lib/search/search-quran";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import { AyahResultCard } from "./ayah-result-card";
import { Highlighted, RowTile, SearchGroup, SearchHeading, SearchRowLink, SearchRowNote } from "./search-row";

export type SearchFilter = "all" | "surahs" | "ayah" | "juz";
const FILTERS: SearchFilter[] = ["all", "surahs", "ayah", "juz"];

/** Surahs shown before "Show all N surahs". */
const SURAH_PREVIEW_COUNT = 5;

const verseHref = (surah: SurahSummary, ayah: number) =>
  ayah > 1 ? `${routes.surah(surah.slug)}#ayah-${ayah}` : routes.surah(surah.slug);

interface SearchResultsProps {
  results: Results;
  /** The normalised text query, for highlighting; empty for number queries. */
  highlight: string;
  surahs: SurahSummary[];
  translationId: string;
  filter: SearchFilter;
  onFilterChange: (filter: SearchFilter) => void;
}

export function SearchResults({ results, highlight, surahs, translationId, filter, onFilterChange }: SearchResultsProps) {
  const text = useUiText();
  const [showAllSurahs, setShowAllSurahs] = useState(false);

  const counts: Record<SearchFilter, number> = {
    surahs: results.surahs.length,
    ayah: (results.ayah ? 1 : 0) + (results.firstAyahOf ? 1 : 0),
    juz: results.juz.length,
    all: 0,
  };
  counts.all = counts.surahs + counts.ayah + counts.juz;

  const shows = (section: Exclude<SearchFilter, "all">) => (filter === "all" || filter === section) && counts[section] > 0;
  const place = (surah: SurahSummary) =>
    surah.revelationPlace === "medinan" ? text.surahs.filters.medinan : text.surahs.filters.meccan;
  const verseLabel = ({ surah, ayah }: VerseRef) => `${surahs[surah - 1]?.nameTransliterated ?? surah} ${surah}:${ayah}`;

  const surahList =
    filter === "all" && !showAllSurahs ? results.surahs.slice(0, SURAH_PREVIEW_COUNT) : results.surahs;
  const hiddenSurahs = results.surahs.length - surahList.length;
  const goTo = shows("ayah") ? results.firstAyahOf : null;
  const leftColumn = shows("surahs") || shows("juz");

  return (
    <div className="flex flex-col gap-1">
      {/* Desktop has room for every section at once (design), so no chips there. */}
      <div role="group" aria-label={text.search.filterLabel} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 desktop:hidden">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => onFilterChange(value)}
            className={cn(
              "inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors duration-150",
              filter === value
                ? "bg-accent font-semibold text-on-accent"
                : "border border-line bg-surface/75 font-medium text-text hover:bg-surface",
            )}
          >
            {text.search.filters[value]}
            <span className="font-medium tabular-nums opacity-70">{counts[value]}</span>
          </button>
        ))}
      </div>

      {shows("ayah") && results.ayah && (
        <AyahResultCard surah={results.ayah.surah} ayah={results.ayah.ayah} translationId={translationId} />
      )}

      <div className={cn(leftColumn && goTo && layoutClasses.search.columns)}>
        {leftColumn && (
          <div className="flex flex-col gap-1">
            {shows("surahs") && (
              <section>
                <SearchHeading>
                  {results.surahs.length > 1 ? text.search.sectionSurahs(results.surahs.length) : text.search.sectionSurah}
                </SearchHeading>
                <SearchGroup>
                  {surahList.map((surah) => (
                    <SearchRowLink
                      key={surah.number}
                      href={routes.surah(surah.slug)}
                      recent={surah.nameTransliterated}
                      tile={<RowTile>{surah.number}</RowTile>}
                      title={<Highlighted label={surah.nameTransliterated} range={findMatch(surah.nameTransliterated, highlight)} />}
                      subtitle={`${surah.nameTranslated} · ${surah.ayahCount} ${text.surahs.ayatUnit} · ${place(surah)}`}
                      trailing={
                        <span lang="ar" dir="rtl" className="shrink-0 font-quran text-[21px] leading-none">
                          {surah.nameArabic}
                        </span>
                      }
                    />
                  ))}
                  {hiddenSurahs > 0 && (
                    <button
                      type="button"
                      data-search-option=""
                      onClick={() => setShowAllSurahs(true)}
                      className="relative flex min-h-12 w-full items-center justify-center gap-1.5 text-[15px] font-semibold text-accent transition-colors hover:bg-accent/5 before:absolute before:start-16 before:end-0 before:top-0 before:h-px before:bg-line"
                    >
                      {text.search.showAll(results.surahs.length)}
                      <ChevronRight aria-hidden="true" className="size-3.5 rtl:rotate-180" strokeWidth={2.4} />
                    </button>
                  )}
                </SearchGroup>
              </section>
            )}

            {shows("juz") && (
              <section>
                <SearchHeading>{text.search.sectionJuz}</SearchHeading>
                <SearchGroup>
                  {results.juz.map((juz) => {
                    const startSurah = surahs[juz.start.surah - 1];
                    if (!startSurah) return null;
                    return (
                      <SearchRowLink
                        key={juz.number}
                        href={verseHref(startSurah, juz.start.ayah)}
                        recent={text.search.juzTitle(juz.number)}
                        tile={<RowTile>{juz.number}</RowTile>}
                        title={text.search.juzTitle(juz.number)}
                        subtitle={text.search.juzRange(verseLabel(juz.start), verseLabel(juz.end))}
                      />
                    );
                  })}
                </SearchGroup>
              </section>
            )}
          </div>
        )}

        {goTo && (
          <section>
            <SearchHeading>{text.search.sectionGoTo}</SearchHeading>
            <SearchGroup>
              <SearchRowLink
                href={routes.surah(goTo.slug)}
                recent={`${goTo.number}:1`}
                tile={
                  <RowTile quiet>
                    <BookOpen className="size-[18px] text-accent" strokeWidth={1.9} />
                  </RowTile>
                }
                title={`${goTo.nameTransliterated} ${goTo.number}:1`}
                subtitle={text.search.firstAyahOf(goTo.nameTransliterated)}
              />
              <SearchRowNote
                tile={
                  <RowTile quiet>
                    <Sparkle className="size-[18px] text-accent" strokeWidth={1.9} />
                  </RowTile>
                }
                title={text.search.ayahHintTitle(`${goTo.number}:${Math.min(10, goTo.ayahCount)}`)}
                subtitle={text.search.ayahHintBody}
              />
            </SearchGroup>
          </section>
        )}
      </div>
    </div>
  );
}
