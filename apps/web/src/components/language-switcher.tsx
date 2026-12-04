"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { useLanguage } from "@/components/providers/language-provider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { Language } from "@/types/language";

type TriggerVariant = "pill" | "menu-item";

interface LanguageSwitcherProps {
  variant?: TriggerVariant;
  /** Flag only when the surrounding @container is under 720px wide (the reader's top bar). */
  compact?: boolean;
  className?: string;
}

function matchesQuery(language: Language, query: string) {
  const haystack = `${language.nameEnglish} ${language.nameNative} ${language.code}`;
  return haystack.toLowerCase().includes(query.toLowerCase());
}

export function LanguageSwitcher({ variant = "pill", compact = false, className }: LanguageSwitcherProps) {
  const text = useUiText();
  const { languages, currentLanguage, setLanguage } = useLanguage();

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const visibleLanguages = useMemo(
    () => (query ? languages.filter((language) => matchesQuery(language, query)) : languages),
    [languages, query],
  );

  const handleSelect = (code: string) => {
    setLanguage(code);
    setIsOpen(false);
    setQuery("");
  };

  const triggerLabel = text.language.change(currentLanguage.nameEnglish);
  const codeLabel = currentLanguage.code.toUpperCase();

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        {variant === "pill" ? (
          <button
            type="button"
            aria-label={triggerLabel}
            className={cn(
              "glass inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-text transition-colors duration-200 hover:glass-hover",
              compact && "@max-[720px]:size-10 @max-[720px]:justify-center @max-[720px]:px-0",
              className,
            )}
          >
            <span aria-hidden="true" className="text-lg leading-none">
              {currentLanguage.flag}
            </span>
            <span className={cn("text-sm font-semibold", compact && "@max-[720px]:hidden")}>{codeLabel}</span>
            <ChevronDown
              aria-hidden="true"
              className={cn("size-4", compact && "@max-[720px]:hidden")}
              strokeWidth={2}
            />
          </button>
        ) : (
          <button
            type="button"
            aria-label={triggerLabel}
            className={cn(
              "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3.5 text-start text-base font-medium text-text hover:bg-surface-2",
              className,
            )}
          >
            <span className="inline-flex items-center gap-2.5">
              <span aria-hidden="true" className="text-lg leading-none">
                {currentLanguage.flag}
              </span>
              {text.language.label}
            </span>
            <span className="text-sm font-semibold text-muted">{codeLabel}</span>
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent className={cn("rounded-3xl p-2", layoutClasses.popover.language)}>
        <label className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3.5 ring-1 ring-transparent transition-shadow focus-within:ring-accent">
          <Search aria-hidden="true" className="size-4 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text.language.search}
            aria-label={text.language.search}
            autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-muted"
          />
        </label>

        <ul className="max-h-[min(380px,60vh)] space-y-0.5 overflow-y-auto overscroll-contain">
          {visibleLanguages.map((language) => {
            const isSelected = language.code === currentLanguage.code;

            return (
              <li key={language.code}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(language.code)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-start transition-colors hover:bg-surface-2 focus-visible:bg-surface-2",
                    isSelected && "bg-surface-2",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-xl leading-none ring-1 ring-line"
                  >
                    {language.flag}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium" dir={language.direction}>
                      {language.nameNative}
                    </span>
                    <span className="block truncate text-sm text-muted">{language.nameEnglish}</span>
                  </span>

                  {isSelected && <Check aria-hidden="true" className="size-[18px] text-text" strokeWidth={2.25} />}
                </button>
              </li>
            );
          })}
        </ul>

        {visibleLanguages.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted">{text.language.empty}</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
