"use client";

import { ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { NativeSelect } from "@/components/ui/native-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { parseQuery } from "@/lib/search/parse-query";
import { searchQuran } from "@/lib/search/search-quran";
import { buildSearchIndex } from "@/lib/surah-filters";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

interface VersePickerProps {
  surahs: SurahSummary[];
  surah: SurahSummary;
  ayah: number;
  onChange: (surah: number, ayah: number) => void;
}

const rowClass =
  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-start transition-colors hover:bg-surface-2 focus-visible:bg-surface-2";

/**
 * Choose the ayah for the card. The search is the app's own (parseQuery +
 * searchQuran, as on Home): a name ("baqarah"), a number ("36") or a
 * reference ("2:255") all work, in any digits. Then step through the ayat
 * with the arrows or the list.
 */
export function VersePicker({ surahs, surah, ayah, onChange }: VersePickerProps) {
  const text = useUiText();
  const t = text.verseCards;
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const index = useMemo(() => buildSearchIndex(surahs), [surahs]);
  const results = useMemo(
    () => searchQuran(parseQuery(query, [text.surahs.juzPrefix]), { surahs, index }),
    [query, surahs, index, text.surahs.juzPrefix],
  );
  // With nothing typed, every surah: the list doubles as a browser.
  const surahRows = query.trim() ? results.surahs : surahs;

  const choose = (surahNumber: number, ayahNumber: number) => {
    onChange(surahNumber, ayahNumber);
    setIsOpen(false);
    setQuery("");
  };

  const ayahNumbers = useMemo(() => Array.from({ length: surah.ayahCount }, (_, at) => at + 1), [surah.ayahCount]);

  return (
    <div className="flex flex-col gap-3 tablet:flex-row tablet:items-end desktop:flex-col desktop:items-stretch">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t.search}
            className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 text-start transition-colors hover:bg-surface-2 tablet:flex-1"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-semibold tabular-nums">
              {surah.number}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium">{surah.nameTransliterated}</span>
              <span className="block truncate text-sm text-muted">{surah.nameTranslated}</span>
            </span>
            <span lang="ar" dir="rtl" className="font-quran text-lg">
              {surah.nameArabic}
            </span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" strokeWidth={2} />
          </button>
        </PopoverTrigger>

        <PopoverContent align="start" className={cn("rounded-3xl p-2", layoutClasses.popover.language)}>
          <label className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3.5 ring-1 ring-transparent transition-shadow focus-within:ring-accent">
            <Search aria-hidden="true" className="size-4 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                if (results.ayah) choose(results.ayah.surah.number, results.ayah.ayah);
                else if (surahRows[0]) choose(surahRows[0].number, 1);
              }}
              placeholder={t.search}
              aria-label={t.search}
              autoComplete="off"
              className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-muted"
            />
          </label>

          <ul className="max-h-[min(380px,60vh)] space-y-0.5 overflow-y-auto overscroll-contain">
            {results.ayah && (
              <li>
                <button type="button" onClick={() => choose(results.ayah!.surah.number, results.ayah!.ayah)} className={cn(rowClass, "bg-surface-2")}>
                  <span className="grid size-8 shrink-0 place-items-center text-accent">
                    <ChevronRight aria-hidden="true" className="size-5 rtl:-scale-x-100" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">
                      {results.ayah.surah.nameTransliterated} {results.ayah.surah.number}:{results.ayah.ayah}
                    </span>
                    <span className="block truncate text-sm text-muted">{t.ayahOf(results.ayah.ayah, results.ayah.surah.ayahCount)}</span>
                  </span>
                </button>
              </li>
            )}
            {surahRows.map((row) => (
              <li key={row.number}>
                <button type="button" aria-pressed={row.number === surah.number} onClick={() => choose(row.number, 1)} className={cn(rowClass, row.number === surah.number && "bg-surface-2")}>
                  <span className="grid size-8 shrink-0 place-items-center text-sm font-semibold text-muted tabular-nums">{row.number}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{row.nameTransliterated}</span>
                    <span className="block truncate text-sm text-muted">{row.nameTranslated}</span>
                  </span>
                  <span lang="ar" dir="rtl" className="font-quran text-base text-muted">
                    {row.nameArabic}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {surahRows.length === 0 && !results.ayah && <p className="px-3 py-6 text-center text-sm text-muted">{t.noResults}</p>}
        </PopoverContent>
      </Popover>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t.previousAyah}
          disabled={ayah <= 1}
          onClick={() => onChange(surah.number, ayah - 1)}
          className="grid size-12 shrink-0 place-items-center rounded-2xl border border-line bg-surface transition-colors hover:bg-surface-2 disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" />
        </button>
        <NativeSelect
          value={String(ayah)}
          onChange={(event) => onChange(surah.number, Number(event.target.value))}
          aria-label={t.ayah}
          className="min-w-32 flex-1"
        >
          {ayahNumbers.map((number) => (
            <option key={number} value={number}>
              {t.ayahOf(number, surah.ayahCount)}
            </option>
          ))}
        </NativeSelect>
        <button
          type="button"
          aria-label={t.nextAyah}
          disabled={ayah >= surah.ayahCount}
          onClick={() => onChange(surah.number, ayah + 1)}
          className="grid size-12 shrink-0 place-items-center rounded-2xl border border-line bg-surface transition-colors hover:bg-surface-2 disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" className="size-5 rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  );
}
