import { ChevronRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { cn } from "@/lib/utils";

/**
 * iOS grouped list (design: Settings, Saved, Practice): a rounded card with
 * thin dividers between rows and an optional small heading above it.
 */
export function ListGroup({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      {title && <h2 className="mb-1.5 px-4 text-[13px] font-semibold text-muted uppercase">{title}</h2>}
      <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">{children}</ul>
    </section>
  );
}

interface ListRowContent {
  icon?: ReactNode;
  label: ReactNode;
  detail?: ReactNode;
  /** Show the › chevron (it flips in RTL). On by default for links. */
  chevron?: boolean;
}

/** Shared row look, for rows built from other components (dialog triggers). */
export const listRowClass =
  "flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-start text-[16px] text-text no-underline transition-colors hover:bg-surface-2";

function RowInner({ icon, label, detail, chevron }: ListRowContent) {
  return (
    <>
      {icon && <span className="grid size-7 shrink-0 place-items-center text-accent">{icon}</span>}
      <span className="min-w-0 flex-1">{label}</span>
      {detail && <span className="shrink-0 text-[15px] text-muted">{detail}</span>}
      {chevron && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted rtl:-scale-x-100" />}
    </>
  );
}

/** A row that navigates (a locale-aware link). */
export function ListLinkRow({ href, chevron = true, ...content }: ListRowContent & { href: string }) {
  return (
    <li>
      <LocaleLink href={href} className={listRowClass}>
        <RowInner chevron={chevron} {...content} />
      </LocaleLink>
    </li>
  );
}

/** A row that acts in place (opens a sheet, toggles a setting). */
export function ListButtonRow({
  chevron = false,
  icon,
  label,
  detail,
  className,
  ...props
}: ListRowContent & Omit<ComponentProps<"button">, "children">) {
  return (
    <li>
      <button type="button" className={cn(listRowClass, className)} {...props}>
        <RowInner icon={icon} label={label} detail={detail} chevron={chevron} />
      </button>
    </li>
  );
}

/** A row holding its own control (a select, a toggle). */
export function ListItemRow({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn("flex min-h-12 items-center gap-3 px-4 py-2", className)}>{children}</li>;
}
