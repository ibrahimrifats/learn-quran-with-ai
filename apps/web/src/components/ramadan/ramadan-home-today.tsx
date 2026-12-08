"use client";

import type { ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";

import { HomeCardIcon, homeCardClass } from "./ramadan-home-card";
import { useRamadan } from "./use-ramadan";

/** The Home card during Ramadan once a plan exists: today's pages (spec: the entry card becomes the Today card). */
export function RamadanHomeToday({ close }: { close: ReactNode }) {
  const t = useUiText().ramadan;
  const { snapshot } = useRamadan();
  const today = snapshot?.today;

  return (
    <div className="relative">
      <LocaleLink href={routes.ramadan} className={homeCardClass}>
        <HomeCardIcon />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{today ? t.fill(t.homeToday, { day: today.day }) : t.title}</span>
          {today && <span className="block text-sm text-muted">{t.fill(t.homeTodayBody, { read: Math.min(today.read, today.target), target: today.target })}</span>}
        </span>
        <span className="shrink-0 text-sm font-semibold text-accent">{t.homeView}</span>
      </LocaleLink>
      {close}
    </div>
  );
}
