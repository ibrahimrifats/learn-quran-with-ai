"use client";

import { ArrowRight, Search } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

import { useSurahSearch } from "./surah-search-context";

export const SURAH_LIST_ANCHOR_ID = "surahs";

export function HeroSearchForm() {
  const text = useUiText();
  const { query, setQuery } = useSurahSearch();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    document.getElementById(SURAH_LIST_ANCHOR_ID)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        "mx-auto mt-9 flex items-center gap-3 rounded-[22px] border border-line-2 bg-surface py-2 pe-2 ps-3.5 shadow-elevation tablet:ps-5",
        "focus-within:border-accent focus-within:shadow-[0_0_0_4px_var(--tint),var(--elevation)]",
        layoutClasses.hero.searchBar,
      )}
    >
      <Search aria-hidden="true" className="size-[22px] shrink-0 text-muted" strokeWidth={2} />

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label={text.hero.searchLabel}
        placeholder={text.hero.searchPlaceholder}
        autoComplete="off"
        className="h-12 min-w-0 flex-1 bg-transparent text-[17px] text-text outline-none placeholder:text-muted"
      />

      <Button type="submit" variant="gradient" aria-label={text.hero.searchAction}>
        <span className="max-tablet:hidden">{text.hero.searchAction}</span>
        <ArrowRight aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
      </Button>
    </form>
  );
}
