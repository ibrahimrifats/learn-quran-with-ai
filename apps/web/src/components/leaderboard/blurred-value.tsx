import { cn } from "@/lib/utils";

interface BlurredValueProps {
  /** Neutral placeholder glyphs only — never pass real data here so Inspect cannot leak it. */
  placeholder: string;
  className?: string;
}

/**
 * Renders a visually blurred placeholder without placing real data in the DOM.
 * Even if someone inspects the HTML, only neutral placeholder glyphs exist.
 */
export function BlurredValue({ placeholder, className }: BlurredValueProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block select-none pointer-events-none blur-[4.5px] text-black/80",
        className,
      )}
    >
      {placeholder}
    </span>
  );
}
