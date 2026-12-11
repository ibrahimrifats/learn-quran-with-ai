import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";
import type { WordStatus } from "@/types/pronunciation";

const STATUS_CLASSES: Record<WordStatus, string> = {
  correct: "text-ok",
  wrong: "text-bad underline decoration-bad decoration-wavy decoration-[1.5px] underline-offset-[0.28em]",
  skipped: "text-muted underline decoration-warn decoration-dotted decoration-2 underline-offset-[0.3em]",
};

interface AyahWordProps {
  word: string;
  status: WordStatus | undefined;
  showStatus: boolean;
  isHidden: boolean;
  isCurrent: boolean;
  /** The reference audio is reciting this word right now. */
  isReciting: boolean;
  /** The word's meaning, shown under it (Settings › Word by word); null for none. */
  gloss?: string | null;
}

export function AyahWord({ word, status, showStatus, isHidden, isCurrent, isReciting, gloss = null }: AyahWordProps) {
  const hasGloss = gloss !== null && !isHidden;
  return (
    <span
      // Found by the recitation auto-scroll (use-follow-recitation.ts).
      data-current-word={isCurrent || undefined}
      className={cn(
        "ms-[0.3em] inline-block rounded-md px-[0.05em]",
        hasGloss && "inline-flex flex-col items-center align-top",
        showStatus && status && STATUS_CLASSES[status],
        isHidden && "rounded-none border-b-2 border-line-2 text-transparent",
        isCurrent && "bg-tint shadow-[0_2px_0_var(--accent)]",
        isReciting && "bg-tint text-accent shadow-[0_2px_0_var(--accent)] transition-colors duration-150 motion-reduce:transition-none",
      )}
    >
      {hasGloss ? <span>{word}</span> : word}
      {hasGloss && (
        // dir="auto": an English meaning reads left to right, an Urdu one right to left.
        <span dir="auto" className={layoutClasses.reader.wordGloss}>
          {gloss}
        </span>
      )}
    </span>
  );
}
