"use client";

import type { ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";

import { HomeCardRing, homeCardCtaClass, homeCardShellClass } from "./ramadan-home-card";
import { useRamadan } from "./use-ramadan";

/** The Home floating progress pill once a plan is active (`Noor Quran Home.html`). */
export function RamadanHomeToday({ close }: { close: ReactNode }) {
  const t = useUiText().ramadan;
  const { snapshot } = useRamadan();
  const today = snapshot?.today;
  const read = today ? Math.min(today.read, today.target) : 0;
  const target = today?.target ?? 0;
  const percent = target > 0 ? Math.max(6, Math.round((read / target) * 100)) : 100;

  return (
    <div role="status" aria-label={t.title} className={homeCardShellClass}>
      <HomeCardRing percent={percent} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-base font-semibold tracking-tight text-[#1B1030] tablet:text-[17px]">
          {today ? t.fill(t.homeToday, { day: today.day }) : t.title}
        </p>
        {today && (
          <p className="truncate text-[13px] text-[#5A4C78] tablet:text-sm">
            {t.fill(t.homeTodayBody, { read, target })}
          </p>
        )}
      </div>
      <LocaleLink href={routes.ramadan} className={homeCardCtaClass}>
        {t.homeView}
      </LocaleLink>
      {close}
    </div>
  );
}
