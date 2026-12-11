import { X } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PopupSheetProps {
  label: string;
  closeLabel: string;
  onClose: () => void;
  /** Decorative picture at the top of the card; it scrolls away with the content. */
  heroSrc: string;
  /** "fade": the picture melts into the card. "title": dark scrim so white text can sit on it. */
  heroStyle: "fade" | "title";
  heroContent?: ReactNode;
  /** Position and width, from layoutClasses. */
  className?: string;
  children: ReactNode;
  /** Pinned under the scrolling area, so the main action is always in reach. */
  footer: ReactNode;
}

/**
 * A floating card of fixed height: hero picture and fields scroll inside it,
 * the footer (submit, "Not now") never moves. Fixed height keeps the card
 * from jumping when a field appears; position: fixed keeps it from pushing
 * the page (no layout shift).
 */
export function PopupSheet({
  label,
  closeLabel,
  onClose,
  heroSrc,
  heroStyle,
  heroContent,
  className,
  children,
  footer,
}: PopupSheetProps) {
  return (
    <section
      role="dialog"
      aria-label={label}
      className={cn(
        "fixed z-50 flex flex-col overflow-hidden rounded-[24px] bg-surface text-text shadow-elevation",
        className,
      )}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className={cn(
          "absolute end-3 top-3 z-10 grid size-9 place-items-center rounded-full backdrop-blur-md transition-colors",
          heroStyle === "title"
            ? "bg-black/35 text-white hover:bg-black/50"
            : "bg-surface/70 text-text hover:bg-surface",
        )}
      >
        <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
      </button>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="relative h-44 shrink-0 overflow-hidden tablet:h-48">
          <Image src={heroSrc} alt="" fill sizes="440px" className="object-cover" />
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-0",
              heroStyle === "fade"
                ? "bg-linear-to-b from-transparent from-55% to-surface"
                : "bg-linear-to-b from-black/0 from-30% to-black/75",
            )}
          />
          {heroContent && <div className="absolute inset-x-5 bottom-4 text-white">{heroContent}</div>}
        </div>

        <div className="px-5 pt-4 pb-5">{children}</div>
      </div>

      <div className="shrink-0 border-t border-line bg-surface px-5 pt-3 pb-4">{footer}</div>
    </section>
  );
}
