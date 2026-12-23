"use client";

import { useUiText } from "@/i18n/ui-text/client";
import { translationSourceUrl } from "@/lib/quran-data/translation-format";
import { cn } from "@/lib/utils";

interface TranslationSourceProps {
  translationId: string;
  /** From `translationCredit`. */
  credit: string;
  className?: string;
}

/** The one line that names the translation on screen, linked to its page. */
export function TranslationSource({ translationId, credit, className }: TranslationSourceProps) {
  const text = useUiText();

  return (
    <a
      href={translationSourceUrl(translationId)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-block text-xs text-muted hover:text-text hover:underline", className)}
    >
      {text.reader.translationCredit(credit)}
    </a>
  );
}
