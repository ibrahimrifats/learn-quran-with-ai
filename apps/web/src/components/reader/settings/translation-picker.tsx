"use client";

import { ChevronDown, Globe } from "lucide-react";
import { useMemo, useState } from "react";

import { LanguageFlag } from "@/components/language-flag";
import { useLanguage } from "@/components/providers/language-provider";
import { SearchableOptions, type SearchableOption } from "@/components/searchable-options";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import type { TranslationOption } from "@/lib/reader/translation-options";
import { cn } from "@/lib/utils";
import type { Language } from "@/types/language";

/** The id of the "Default for this language" row; the setting stores null for it. */
const DEFAULT_ID = "";

/** The translation's language flag; a globe for the default row or a language without one. */
function OptionFlag({ language }: { language: Language | null }) {
  return language ? <LanguageFlag language={language} className="h-4 w-6" /> : <Globe className="size-[18px]" strokeWidth={2} />;
}

interface TranslationPickerProps {
  options: TranslationOption[];
  /** The chosen translation id; null means the language's default. */
  value: string | null;
  onChange: (translationId: string | null) => void;
}

/**
 * Settings › Translation: the same popover and searchable list as the
 * language switcher in the top bar, so choosing a translation feels the same
 * as choosing a language. Readers can search by translator or language
 * ("saheeh", "bangla", "বাংলা").
 */
export function TranslationPicker({ options, value, onChange }: TranslationPickerProps) {
  const text = useUiText();
  const t = text.settings;
  const { languages } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const languageByCode = useMemo(() => new Map(languages.map((language) => [language.code, language])), [languages]);
  const flagFor = (code: string) => <OptionFlag language={languageByCode.get(code) ?? null} />;

  const items = useMemo<SearchableOption[]>(
    () => [
      { id: DEFAULT_ID, title: t.translationDefault, leading: <OptionFlag language={null} /> },
      ...options.map((option) => ({
        id: option.id,
        title: option.label,
        subtitle: option.languageName,
        leading: <OptionFlag language={languageByCode.get(option.languageCode) ?? null} />,
        keywords: option.languageCode,
      })),
    ],
    [options, languageByCode, t.translationDefault],
  );

  const selected = options.find((option) => option.id === value) ?? null;

  const handleSelect = (id: string) => {
    onChange(id === DEFAULT_ID ? null : id);
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t.translationChange}
          className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 text-start text-text transition-colors hover:bg-surface-2"
        >
          <span aria-hidden="true" className="inline-flex shrink-0 text-muted">
            {selected ? flagFor(selected.languageCode) : <OptionFlag language={null} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium">{selected?.label ?? t.translationDefault}</span>
            {selected && <span className="block truncate text-sm text-muted">{selected.languageName}</span>}
          </span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" strokeWidth={2} />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className={cn("rounded-3xl p-2", layoutClasses.popover.language)}>
        <SearchableOptions
          options={items}
          selectedId={value ?? DEFAULT_ID}
          onSelect={handleSelect}
          searchLabel={t.translationSearch}
          emptyLabel={t.translationEmpty}
          listClassName="max-h-[min(380px,60vh)] overflow-y-auto overscroll-contain"
        />
      </PopoverContent>
    </Popover>
  );
}
