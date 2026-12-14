"use client";

import { Search, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useReaderSettings } from "@/components/reader/settings/reader-settings-context";
import { translationForLocale } from "@/lib/reader/reader-settings";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { parseQuery } from "@/lib/search/parse-query";
import { addRecentSearch, recentSearchStore } from "@/lib/search/recent-searches";
import { countResults, searchQuran } from "@/lib/search/search-quran";
import { buildSearchIndex } from "@/lib/surah-filters";
import { cn } from "@/lib/utils";
import type { SurahSummary } from "@/types/quran";

import { SearchResults, type SearchFilter } from "./search-results";
import { SearchIdle, SearchNoResults } from "./search-states";

const PHONE = "(max-width: 640px)";

interface QuranSearchProps {
  surahs: SurahSummary[];
  /** The visitor's language's default translation, for the ayah preview. */
  defaultTranslationId: string;
}

/**
 * Search for a surah, juz or ayah (design). Everything runs on the 114
 * surahs already on the page plus a fixed juz table, so typing never waits
 * on the network; only the "2:255" preview loads one file.
 *
 * Keyboard: ↓ ↑ move through results (real links and buttons, so Enter and
 * screen readers work natively), Enter in the box opens the first result,
 * Esc closes.
 */
export function QuranSearch({ surahs, defaultTranslationId }: QuranSearchProps) {
  const text = useUiText();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<SearchFilter>("all");

  const recent = useSyncExternalStore(recentSearchStore.subscribe, recentSearchStore.read, () => recentSearchStore.empty);
  const locale = useCurrentLocale();
  const translationId = translationForLocale(useReaderSettings().settings, locale) ?? defaultTranslationId;

  const index = useMemo(() => buildSearchIndex(surahs), [surahs]);
  const parsed = useMemo(() => parseQuery(query, [text.surahs.juzPrefix]), [query, text.surahs.juzPrefix]);
  const results = useMemo(() => searchQuran(parsed, { surahs, index }), [parsed, surahs, index]);
  const resultCount = countResults(results);

  const close = useCallback(() => {
    setOpen(false);
    // On phones the box sits inside the closed sheet: drop focus so the keyboard hides.
    if (window.matchMedia(PHONE).matches) inputRef.current?.blur();
  }, []);

  // Tablet and desktop: a click outside closes the dropdown.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Phones: the sheet covers the page, so the page behind must not scroll.
  useEffect(() => {
    if (!open || !window.matchMedia(PHONE).matches) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  const changeQuery = (value: string) => {
    setQuery(value);
    setFilter("all");
    setOpen(true);
  };

  const pick = (value: string) => {
    changeQuery(value);
    inputRef.current?.focus();
  };

  const cancel = () => {
    setQuery("");
    setFilter("all");
    close();
  };

  const options = () => [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-search-option]") ?? [])];

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    const list = options();
    if (list.length === 0) return;
    event.preventDefault();
    setOpen(true);
    const at = list.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? at + 1 : at - 1;
    if (next < 0) inputRef.current?.focus();
    else list[Math.min(next, list.length - 1)]?.focus();
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || resultCount === 0) return;
    event.preventDefault();
    options()[0]?.click();
  };

  // Opening any result: remember it, then close.
  const onPanelClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("a[data-search-option]");
    if (!target) return;
    const label = target.dataset.recent;
    if (label) recentSearchStore.write(addRecentSearch(recentSearchStore.read(), label));
    setQuery("");
    setOpen(false);
  };

  const removeRecent = (value: string) => recentSearchStore.write(recentSearchStore.read().filter((item) => item !== value));

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} className={cn("relative", open && layoutClasses.search.sheetOpen)}>
      <div role="search" className="flex items-center gap-2.5">
        <label
          className="flex h-[50px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl border-2 border-transparent bg-surface px-3.5 transition-colors focus-within:border-accent"
        >
          <Search aria-hidden="true" className="size-5 shrink-0 text-accent" strokeWidth={2.1} />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={onInputKeyDown}
            aria-label={text.hero.searchLabel}
            aria-controls={open ? panelId : undefined}
            placeholder={text.hero.searchPlaceholder}
            autoComplete="off"
            spellCheck={false}
            className="h-full min-w-0 flex-1 bg-transparent text-base font-medium text-text outline-none placeholder:font-normal placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              aria-label={text.search.clear}
              onClick={() => pick("")}
              className="-me-2.5 flex size-11 shrink-0 items-center justify-center rounded-full"
            >
              <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-text/15 text-surface">
                <X className="size-3" strokeWidth={2.6} />
              </span>
            </button>
          )}
        </label>

        {open && (
          <button type="button" onClick={cancel} className="h-11 shrink-0 px-1 text-base font-medium text-accent tablet:hidden">
            {text.search.cancel}
          </button>
        )}
      </div>

      {/* Screen readers hear how many results there are while typing. */}
      <p aria-live="polite" className="sr-only">
        {open && parsed.kind !== "empty" ? text.search.results(resultCount) : ""}
      </p>

      {open && (
        <div id={panelId} onClick={onPanelClick} className={layoutClasses.search.panel}>
          {parsed.kind === "empty" ? (
            <SearchIdle
              surahs={surahs}
              recent={recent}
              onPick={pick}
              onRemoveRecent={removeRecent}
              onClearRecent={() => recentSearchStore.write([])}
            />
          ) : resultCount === 0 ? (
            <SearchNoResults query={query.trim()} surahs={surahs} onPick={pick} />
          ) : (
            <SearchResults
              key={query.trim()}
              results={results}
              highlight={parsed.kind === "text" ? parsed.normalized : ""}
              surahs={surahs}
              translationId={translationId}
              filter={filter}
              onFilterChange={setFilter}
            />
          )}

          <KeyboardHints />
        </div>
      )}
    </div>
  );
}

/** Desktop only (design): the keys that work in the dropdown. */
function KeyboardHints() {
  const text = useUiText();
  const key = "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border border-line bg-surface px-1.5 text-xs font-semibold";

  return (
    <div aria-hidden="true" className="mt-2.5 hidden gap-[18px] border-t border-line px-2 pt-2.5 pb-1 text-[13px] text-muted desktop:flex">
      <span className="inline-flex items-center gap-1.5">
        <kbd className={key}>↑</kbd>
        <kbd className={key}>↓</kbd> {text.search.keyMove}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <kbd className={key}>↵</kbd> {text.search.keyOpen}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <kbd className={key}>esc</kbd> {text.search.keyClose}
      </span>
    </div>
  );
}
