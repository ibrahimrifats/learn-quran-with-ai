"use client";

import { useMemo, useState } from "react";

import { LanguageFlag } from "@/components/language-flag";
import { useLanguage } from "@/components/providers/language-provider";
import { SearchableOptions } from "@/components/searchable-options";
import { useUiText } from "@/i18n/ui-text/client";

/**
 * Searchable interface-language list, shared by the language popover and the
 * Settings › Language page. The list itself is SearchableOptions, the same
 * one Settings › Translation uses.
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
  // Marked at once, before the new language's page arrives (a full route
  // change): the tap gets visible feedback in the next frame, which is what
  // INP measures, instead of nothing until the navigation ends.
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const options = useMemo(
    () =>
      languages.map((language) => ({
        id: language.code,
        title: language.nameNative,
        subtitle: language.nameEnglish,
        titleDir: language.direction,
        leading: <LanguageFlag language={language} className="h-4 w-6" />,
        keywords: language.code,
      })),
    [languages],
  );

  const handleSelect = (code: string) => {
    if (code !== currentLanguage.code) {
      setPendingCode(code);
      setLanguage(code);
    }
    onSelected?.();
  };

  return (
    <SearchableOptions
      options={options}
      selectedId={currentLanguage.code}
      pendingId={pendingCode}
      onSelect={handleSelect}
      searchLabel={text.language.search}
      emptyLabel={text.language.empty}
      listClassName={listClassName}
    />
  );
}
