"use client";

import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";
import type { Tafseer } from "@/types/quran";

/**
 * The tafseer text itself. `lang` tells screen readers and the browser's
 * translator which language it is in, so "Translate this page" works on it.
 */
export function TafseerArticle({ tafseer, className }: { tafseer: Tafseer; className?: string }) {
  const text = useUiText();

  return (
    <article lang={tafseer.languageCode} className={cn("flex flex-col gap-4", className)}>
      {tafseer.paragraphs.map((paragraph, index) => (
        <p key={index} className="text-base leading-[1.75] text-text">
          {paragraph}
        </p>
      ))}

      <footer className="border-t border-line pt-4 text-sm text-muted">
        <p className="font-medium text-text">{text.tafseer.source(tafseer.sourceName)}</p>
        {tafseer.sourceDescription && <p className="mt-1 leading-relaxed">{tafseer.sourceDescription}</p>}
      </footer>
    </article>
  );
}
