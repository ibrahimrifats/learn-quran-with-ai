"use client";

import { BookOpen, Languages, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { SUPPORTED_LANGUAGES } from "@/config/languages";
import { useUiText } from "@/i18n/ui-text/client";
import { languageNameFor } from "@/lib/reader/translation-options";
import type { Tafseer } from "@/types/quran";

import { TafseerArticle } from "./tafseer-article";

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
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-2 bg-surface-2 px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-[14px] bg-tint text-accent">
        <BookOpen aria-hidden="true" className="size-6" strokeWidth={2} />
      </span>

      <h3 className="font-heading text-lg font-semibold">{text.tafseer.comingSoonInTitle(ownLanguage)}</h3>

      <p className="max-w-sm text-sm leading-relaxed text-muted">{text.tafseer.availableIn(availableList)}</p>

      <div className="mt-1 flex flex-wrap justify-center gap-2">
        {languages.map((language) => {
          const isLoading = state.status === "loading" && state.language === language;
          return (
            <Button key={language} variant="gradient" disabled={state.status === "loading"} onClick={() => load(language)}>
              {isLoading ? (
                <LoaderCircle aria-hidden="true" className="size-[18px] animate-spin motion-reduce:animate-none" />
              ) : (
                <BookOpen aria-hidden="true" className="size-[18px]" strokeWidth={2} />
              )}
              {isLoading ? text.tafseer.loading : text.tafseer.readIn(nameOf(language))}
            </Button>
          );
        })}
      </div>

      {state.status === "failed" && (
        <p role="alert" className="text-sm text-bad">
          {text.tafseer.loadFailed}
        </p>
      )}
    </div>
  );
}
