"use client";

import { Languages } from "lucide-react";
import { useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { SUPPORTED_LANGUAGES } from "@/config/languages";
import { useUiText } from "@/i18n/ui-text/client";
import { languageNameFor } from "@/lib/reader/translation-options";
import type { Tafseer } from "@/types/quran";

import { TafseerArticle } from "./tafseer-article";
import { TafseerComingSoonCard } from "./tafseer-coming-soon-card";

interface OtherLanguageTafseerProps {
  surahSlug: string;
  ayahNumber: number;
  /** Languages that have tafseer, other than the visitor's, e.g. ["bn"]. */
  languages: string[];
}

type LoadState =
  | { status: "idle" }
  | { status: "loading"; language: string }
  | { status: "loaded"; tafseer: Tafseer }
  | { status: "failed"; language: string };

/**
 * Shown when the visitor's language has no tafseer yet but another language
 * does: says so, and loads that tafseer on request so the visitor can read
 * it with the browser's translator. Fetched on click, never with the page,
 * so pages in other languages don't carry text most visitors won't open.
 */
export function OtherLanguageTafseer({ surahSlug, ayahNumber, languages }: OtherLanguageTafseerProps) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const [state, setState] = useState<LoadState>({ status: "idle" });

  const nameOf = (code: string) => languageNameFor(code, locale, SUPPORTED_LANGUAGES);
  const ownLanguage = nameOf(locale);
  const availableList = new Intl.ListFormat(locale, { type: "conjunction" }).format(languages.map(nameOf));

  async function load(language: string) {
    setState({ status: "loading", language });
    try {
      const response = await fetch(`/api/tafseer/${language}/${encodeURIComponent(surahSlug)}/${ayahNumber}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setState({ status: "loaded", tafseer: (await response.json()) as Tafseer });
    } catch {
      setState({ status: "failed", language });
    }
  }

  if (state.status === "loaded") {
    return (
      <div className="flex flex-col gap-4">
        <p className="flex items-start gap-2 rounded-xl bg-tint px-4 py-3 text-sm text-text">
          <Languages aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
          {text.tafseer.translateHint(ownLanguage)}
        </p>
        <TafseerArticle tafseer={state.tafseer} />
      </div>
    );
  }

  return (
    <TafseerComingSoonCard
      ownLanguage={ownLanguage}
      availableList={availableList}
      choices={languages.map((code) => ({ code, name: nameOf(code) }))}
      loadingCode={state.status === "loading" ? state.language : null}
      hasFailed={state.status === "failed"}
      onLoad={load}
    />
  );
}
