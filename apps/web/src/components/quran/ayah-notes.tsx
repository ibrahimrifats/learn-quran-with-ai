"use client";

import { useUiText } from "@/i18n/ui-text/client";

/**
 * The translator's notes, as published. Closed at first, so the page stays
 * calm; native <details>, so it needs no state and works from the keyboard.
 */
export function AyahNotes({ footnotes }: { footnotes: string | undefined }) {
  const text = useUiText();
  if (!footnotes) return null;

  return (
    <details className="mt-1.5 text-sm text-muted">
      <summary className="inline-block cursor-pointer text-xs font-medium underline decoration-dotted underline-offset-4 hover:text-text">{text.reader.notes}</summary>
      <p dir="auto" className="mt-1.5 text-start leading-relaxed whitespace-pre-line">
        {footnotes}
      </p>
    </details>
  );
}
