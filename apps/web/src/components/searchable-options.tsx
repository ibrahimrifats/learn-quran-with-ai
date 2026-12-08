"use client";

import { Check, LoaderCircle, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface SearchableOption {
  id: string;
  title: string;
  subtitle?: string;
  /** For a title in its own script, e.g. "اردو" ("rtl") or "বাংলা" ("ltr"). */
  titleDir?: "ltr" | "rtl" | "auto";
  /** Shown before the text, e.g. a flag. */
  leading?: ReactNode;
  /** Extra words the search matches, e.g. a language code. */
  keywords?: string;
}

interface SearchableOptionsProps {
  options: SearchableOption[];
  selectedId: string | null;
  /** Marked while its choice is being applied (for example a page change). */
  pendingId?: string | null;
  onSelect: (id: string) => void;
  searchLabel: string;
  emptyLabel: string;
  listClassName?: string;
}

const searchText = (option: SearchableOption) => `${option.title} ${option.subtitle ?? ""} ${option.keywords ?? ""}`.toLowerCase();

/**
 * A searchable list of choices: the language popover and Settings ›
 * Translation share it, so both look and behave the same. Filtering is a
 * linear scan, O(n) per keystroke over at most ~80 rows: too small to need
 * an index.
 */
export function SearchableOptions({
  options,
  selectedId,
  pendingId = null,
  onSelect,
  searchLabel,
  emptyLabel,
  listClassName,
}: SearchableOptionsProps) {
  const [query, setQuery] = useState("");

  const visibleOptions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? options.filter((option) => searchText(option).includes(needle)) : options;
  }, [options, query]);

  return (
    <>
      <label className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3.5 ring-1 ring-transparent transition-shadow focus-within:ring-accent">
        <Search aria-hidden="true" className="size-4 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          autoComplete="off"
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-muted"
        />
      </label>

      <ul className={cn("space-y-0.5", listClassName)}>
        {visibleOptions.map((option) => {
          const isPending = option.id === pendingId;
          const isSelected = pendingId ? isPending : option.id === selectedId;

          return (
            <li key={option.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                aria-busy={isPending || undefined}
                onClick={() => onSelect(option.id)}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-start transition-colors hover:bg-surface-2 focus-visible:bg-surface-2",
                  isSelected && "bg-surface-2",
                )}
              >
                {option.leading && (
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center text-muted">
                    {option.leading}
                  </span>
                )}

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium" dir={option.titleDir}>
                    {option.title}
                  </span>
                  {option.subtitle && <span className="block truncate text-sm text-muted">{option.subtitle}</span>}
                </span>

                {isPending ? (
                  <LoaderCircle aria-hidden="true" className="size-[18px] animate-spin text-accent" />
                ) : (
                  isSelected && <Check aria-hidden="true" className="size-[18px] text-accent" strokeWidth={2.25} />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {visibleOptions.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">{emptyLabel}</p>}
    </>
  );
}
