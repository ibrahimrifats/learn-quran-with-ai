"use client";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";

import { useRamadan } from "./use-ramadan";

/** The slim "Today: 25 of 40 pages" bar in the reader while a plan is active (spec). */
export function RamadanReaderBar() {
  const t = useUiText().ramadan;
  const { snapshot } = useRamadan();
  const today = snapshot?.today;
  if (!today || today.target === 0) return null;
  const read = Math.min(today.read, today.target);

  return (
    <LocaleLink href={routes.ramadan} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-2 text-sm text-text no-underline">
      <span className="font-medium whitespace-nowrap tabular-nums">{t.fill(t.readerBar, { read, target: today.target })}</span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <span className="block h-full rounded-full bg-accent" style={{ width: `${(read / today.target) * 100}%` }} />
      </span>
    </LocaleLink>
  );
}
