"use client";

import { Check, LoaderCircle, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { LanguageFlag } from "@/components/language-flag";
import { useLanguage } from "@/components/providers/language-provider";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { Language } from "@/types/language";

function matchesQuery(language: Language, query: string) {
  const haystack = `${language.nameEnglish} ${language.nameNative} ${language.code}`;
  return haystack.toLowerCase().includes(query.toLowerCase());
}

/**
 * Searchable language list, shared by the language popover and the
 * Settings › Language page. Filtering is a linear scan, O(n) per keystroke
 * over 56 languages: far too small to need an index.
 */
export function LanguageOptions({
  onSelected,
  listClassName,
}: {
  onSelected?: () => void;
  listClassName?: string;
}) {
  const text = useUiText();
  const { languages, currentLanguage, setLanguage } = useLanguage();
  const [query, setQuery] = useState("");
  // Marked at once, before the new language's page arrives (a full route
  // change): the tap gets visible feedback in the next frame, which is what
  // INP measures, instead of nothing until the navigation ends.
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const visibleLanguages = useMemo(
    () => (query ? languages.filter((language) => matchesQuery(language, query)) : languages),
    [languages, query],
  );

  const handleSelect = (code: string) => {
    if (code === currentLanguage.code) {
      onSelected?.();
      return;
    }

    setPendingCode(code);
    setLanguage(code);
    onSelected?.();
  };

  return (
    <>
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

      <ul className={cn("space-y-0.5", listClassName)}>
        {visibleLanguages.map((language) => {
          const isPending = language.code === pendingCode;
          const isSelected = pendingCode ? isPending : language.code === currentLanguage.code;

          return (
            <li key={language.code}>
              <button
                type="button"
                aria-pressed={isSelected}
                aria-busy={isPending || undefined}
                onClick={() => handleSelect(language.code)}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-start transition-colors hover:bg-surface-2 focus-visible:bg-surface-2",
                  isSelected && "bg-surface-2",
                )}
              >
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center text-muted">
                  <LanguageFlag language={language} className="h-4 w-6" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium" dir={language.direction}>
                    {language.nameNative}
                  </span>
                  <span className="block truncate text-sm text-muted">{language.nameEnglish}</span>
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

      {visibleLanguages.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">{text.language.empty}</p>}
    </>
  );
}
