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
}

export function AyahWord({ word, status, showStatus, isHidden, isCurrent }: AyahWordProps) {
  return (
    <span
      className={cn(
        "ms-[0.3em] inline-block rounded-md px-[0.05em]",
        showStatus && status && STATUS_CLASSES[status],
        isHidden && "rounded-none border-b-2 border-line-2 text-transparent",
        isCurrent && "bg-tint shadow-[0_2px_0_var(--accent)]",
      )}
    >
      {word}
    </span>
  );
}
