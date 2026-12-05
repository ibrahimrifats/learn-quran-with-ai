import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { cn } from "@/lib/utils";

/** A white rounded group of rows (iOS inset list). */
export function SearchGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-[20px] border border-line/60 bg-surface", className)}>{children}</div>;
}

/** Small caps heading above a group. */
export function SearchHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between px-2 pt-2 pb-1.5">
      <h3 className="text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{children}</h3>
      {action}
    </div>
  );
}

// Rows after the first get a hairline that starts after the tile (inset divider).
const ROW =
  "relative flex min-h-[62px] items-center gap-3.5 px-3.5 py-3 text-text before:absolute before:start-16 before:end-0 before:top-0 before:h-px before:bg-line first:before:hidden";
const ROW_INTERACTIVE = "no-underline transition-colors duration-150 hover:bg-accent/5 focus-visible:bg-accent/5";

/** The rounded square at the start of a row: a number or an icon. */
export function RowTile({ children, quiet = false }: { children: ReactNode; quiet?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-[38px] shrink-0 items-center justify-center rounded-xl text-sm font-bold tabular-nums",
        quiet ? "bg-surface-2 text-muted" : "bg-tint text-accent",
      )}
    >
      {children}
    </span>
  );
}

interface SearchRowLinkProps {
  href: string;
  tile: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shown at the end, e.g. the surah's Arabic name. */
  trailing?: ReactNode;
  /** Saved to recent searches when the row is opened. */
  recent: string;
}

/** One result that opens a page. Arrow keys move between these (data-search-option). */
export function SearchRowLink({ href, tile, title, subtitle, trailing, recent }: SearchRowLinkProps) {
  return (
    <LocaleLink href={href} data-search-option="" data-recent={recent} className={cn(ROW, ROW_INTERACTIVE)}>
      {tile}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold">{title}</span>
        {subtitle && <span className="mt-0.5 block truncate text-[13px] text-muted">{subtitle}</span>}
      </span>
      {trailing}
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted/60 rtl:rotate-180" strokeWidth={2.2} />
    </LocaleLink>
  );
}

/** A row that only informs (no link), e.g. "Type 18:10 for a specific ayah". */
export function SearchRowNote({ tile, title, subtitle }: { tile: ReactNode; title: ReactNode; subtitle: ReactNode }) {
  return (
    <div className={ROW}>
      {tile}
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium">{title}</span>
        <span className="mt-0.5 block text-[13px] text-muted">{subtitle}</span>
      </span>
    </div>
  );
}

/** Marks the part of `label` that matched, e.g. "**Al-Mu**'minun". */
export function Highlighted({ label, range }: { label: string; range: [number, number] | null }) {
  if (!range) return label;
  const [start, end] = range;
  return (
    <>
      {label.slice(0, start)}
      <mark className="rounded bg-accent/20 px-px text-inherit">{label.slice(start, end)}</mark>
      {label.slice(end)}
    </>
  );
}
