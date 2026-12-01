"use client";

import { BookOpen } from "lucide-react";

import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { Tafseer } from "@/types/quran";

interface TafseerContentProps {
  tafseer: Tafseer | null;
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

export function TafseerContent({ tafseer, className }: TafseerContentProps) {
  const text = useUiText();

  if (!tafseer) return <TafseerComingSoon />;

  return (
    <article lang={tafseer.languageCode} className={cn("flex flex-col gap-4", className)}>
      {tafseer.paragraphs.map((paragraph, index) => (
        <p key={index} className="text-base leading-[1.75] text-text">
          {paragraph}
        </p>
      ))}

      <p className="text-sm text-muted">{text.tafseer.source(tafseer.sourceName)}</p>
    </article>
  );
}
