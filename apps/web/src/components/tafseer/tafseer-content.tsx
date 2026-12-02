"use client";

import { BookOpen } from "lucide-react";

import { useUiText } from "@/i18n/ui-text/client";
import type { Tafseer } from "@/types/quran";

import { OtherLanguageTafseer } from "./other-language-tafseer";
import { TafseerArticle } from "./tafseer-article";

interface TafseerContentProps {
  tafseer: Tafseer | null;
  surahSlug: string;
  ayahNumber: number;
  /** Languages with tafseer other than the visitor's; offered when `tafseer` is null. */
  otherLanguages: string[];
  className?: string;
}

function TafseerComingSoon() {
  const text = useUiText();

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-2 bg-surface-2 px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-[14px] bg-tint text-accent">
        <BookOpen aria-hidden="true" className="size-6" strokeWidth={2} />
      </span>

      <h3 className="font-heading text-lg font-semibold">{text.tafseer.comingSoonTitle}</h3>

      <p className="max-w-sm text-sm leading-relaxed text-muted">{text.tafseer.comingSoonBody}</p>
    </div>
  );
}

export function TafseerContent({ tafseer, surahSlug, ayahNumber, otherLanguages, className }: TafseerContentProps) {
  if (tafseer) return <TafseerArticle tafseer={tafseer} className={className} />;

  if (otherLanguages.length > 0) {
    // The key gives each ayah a fresh component, so a tafseer loaded for one
    // ayah never shows under the next one in the reader's sheet.
    return (
      <OtherLanguageTafseer
        key={`${surahSlug}:${ayahNumber}`}
        surahSlug={surahSlug}
        ayahNumber={ayahNumber}
        languages={otherLanguages}
      />
    );
  }

  return <TafseerComingSoon />;
}
