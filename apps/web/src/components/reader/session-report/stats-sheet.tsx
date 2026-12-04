"use client";

import type { ComponentProps } from "react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";

import { SessionReport } from "./session-report";

type StatsSheetProps = Omit<ComponentProps<typeof SessionReport>, "className"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * The session report in a bottom sheet, opened from the mic bar's
 * statistics button where the report has no room beside the ayat (phones,
 * narrow windows). Same component, same data: score, word counts and the
 * learner's own recording to replay.
 */
export function StatsSheet({ open, onOpenChange, ...reportProps }: StatsSheetProps) {
  const text = useUiText();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={text.settings.close} aria-describedby={undefined}>
        <SheetTitle className="sr-only">{text.report.title}</SheetTitle>
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 pt-14">
          <SessionReport {...reportProps} className="border-0 p-2 tablet:p-3" />
        </div>
      </SheetContent>
    </Sheet>
  );
}
