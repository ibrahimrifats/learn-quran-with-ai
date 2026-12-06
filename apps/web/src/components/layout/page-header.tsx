import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Controls at the end of the title row (e.g. the language button). */
  actions?: ReactNode;
  /** A parent screen to go back to (sub-pages such as Settings › Language). */
  back?: { href: string; label: string };
  className?: string;
}

/** iOS large-title header from the design. */
export function PageHeader({ title, subtitle, actions, back, className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-1", className)}>
      {back && (
        <LocaleLink
          href={back.href}
          className="-ms-1.5 mb-1 inline-flex min-h-11 w-fit items-center gap-0.5 pe-2 text-[17px] text-accent no-underline"
        >
          <ChevronLeft aria-hidden="true" className="size-6 rtl:-scale-x-100" strokeWidth={2} />
          {back.label}
        </LocaleLink>
      )}

      <div className="flex items-center justify-between gap-3">
        <h1 className={layoutClasses.largeTitle}>{title}</h1>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>

      {subtitle && <p className="text-[15px] text-muted">{subtitle}</p>}
    </header>
  );
}
