import { cn } from "@/lib/utils";

interface ReadingProgressProps {
  ayah: number;
  total: number;
  locale: string;
  /** "Ayah 16 of 286", already in the visitor's language. */
  label: string;
  className?: string;
}

/** How far into the surah the reader is: a label, a percentage and a thin bar. */
export function ReadingProgress({ ayah, total, locale, label, className }: ReadingProgressProps) {
  const ratio = total > 0 ? Math.min(1, ayah / total) : 0;
  // Intl, not "%" in the text: some languages put the sign first or use other digits.
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(ratio);

  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex justify-between gap-3 text-xs font-medium text-muted tabular-nums">
        <span className="truncate">{label}</span>
        <span>{percent}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={ayah}
        className="h-1.5 overflow-hidden rounded-full bg-(--progress-track)"
      >
        {/* min-w keeps ayah 1 of 286 visible as a dot instead of nothing. */}
        <div className="h-full min-w-3.5 rounded-full bg-accent" style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}
