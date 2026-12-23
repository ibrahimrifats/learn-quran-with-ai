"use client";

import { BookOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { NativeSelect } from "@/components/ui/native-select";
import { clientServices } from "@/data/client-services";
import type { TafseerSourceInfo } from "@/data/ports/quran-ports";
import { useUiText } from "@/i18n/ui-text/client";
import type { Tafseer } from "@/types/quran";

interface TafseerPickerProps {
  chosenId: string | null;
  /** The tafseer on screen: marks which source is in use before any choice. */
  shown: Tafseer | null;
  onChoose: (sourceId: string | null) => void;
}

function languageName(code: string, locale: string) {
  try {
    return new Intl.DisplayNames([locale, "en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * The tafseers in the database, by language. Hidden while there is nothing to
 * choose (one source, or no internet), so the sheet stays simple.
 */
export function TafseerPicker({ chosenId, shown, onChoose }: TafseerPickerProps) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const [sources, setSources] = useState<TafseerSourceInfo[]>([]);

  useEffect(() => {
    let isActive = true;
    clientServices.surahTafseer
      .sources()
      .then((list) => isActive && setSources(list))
      .catch(() => {});
    return () => {
      isActive = false;
    };
  }, []);

  // Kept while something is chosen, so a reader can always go back.
  if (sources.length < 2 && !chosenId) return null;

  const inUse = sources.find((source) => source.name === shown?.sourceName && source.languageCode === shown.languageCode);
  const languages = [...new Set(sources.map((source) => source.languageCode))];

  return (
    <NativeSelect
      aria-label={text.tafseer.choose}
      icon={<BookOpen className="size-4" />}
      value={chosenId ?? inUse?.id ?? ""}
      onChange={(event) => onChoose(event.target.value || null)}
      className="mb-5"
    >
      <option value="">{text.tafseer.choose}</option>
      {languages.map((code) => (
        <optgroup key={code} label={languageName(code, locale)}>
          {sources
            .filter((source) => source.languageCode === code)
            .map((source) => (
              <option key={source.id} value={source.id}>
                {source.name}
              </option>
            ))}
        </optgroup>
      ))}
    </NativeSelect>
  );
}
