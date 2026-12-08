"use client";

import { Moon, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { ramadanHomeCardStore } from "@/lib/ramadan/plan-store";
import { daysUntilRamadan, isRamadanSeason, isSnoozed, RAMADAN } from "@/lib/ramadan/ramadan-calendar";
import { daysBetween } from "@/lib/ramadan/dates";

import { useNowMinute, useRamadanPlan, useToday } from "./use-has-ramadan-plan";

// With a plan, today's numbers need the plan maths and page map: loaded only then.
const RamadanHomeToday = dynamic(() => import("./ramadan-home-today").then((module) => module.RamadanHomeToday), { ssr: false });

/** The design's card: a soft accent glow on the surface, an icon tile, the text and one action. */
export const homeCardClass =
  "relative flex items-center gap-4 rounded-[20px] border border-line-2 p-4 pe-14 text-text no-underline transition-colors hover:brightness-[0.98] [background:radial-gradient(120%_140%_at_0%_0%,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_60%),var(--surface)]";

export function HomeCardIcon() {
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-on-accent">
      <Moon aria-hidden="true" className="size-5.5" />
    </span>
  );
}

/**
 * Home: the Ramadan card (design "Noor Quran Home"). Before Ramadan a
 * countdown; during it the reader's day, or an invitation to plan. Closing it
 * hides it for 24 hours, then it comes back. Nothing after Ramadan.
 * Shown after hydration only, so the Home HTML stays the same for everyone.
 */
export function RamadanHomeCard() {
  const t = useUiText().ramadan;
  const plan = useRamadanPlan();
  const today = useToday();
  const now = useNowMinute();
  const dismissedAt = useSyncExternalStore(ramadanHomeCardStore.subscribe, ramadanHomeCardStore.read, () => ramadanHomeCardStore.empty);

  if (!today || isSnoozed(dismissedAt, now)) return null;

  const days = daysUntilRamadan(today);
  const inSeason = isRamadanSeason(today);
  const close = (
    <button
      type="button"
      aria-label={t.homeHide}
      onClick={() => ramadanHomeCardStore.write(Date.now())}
      className="absolute end-2 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-text"
    >
      <X aria-hidden="true" className="size-5" />
    </button>
  );

  if (plan && today >= plan.startDate) return <RamadanHomeToday close={close} />;

  const title = inSeason
    ? days > 0
      ? t.homeCountdown(days, RAMADAN.year)
      : days === 0
        ? t.fill(t.homeStartsToday, { year: RAMADAN.year })
        : t.fill(t.homeMubarak, { day: daysBetween(RAMADAN.startDate, today) + 1 })
    : t.homePlanTitle;
  const body = inSeason ? (days >= 0 ? t.homeCountdownBody : t.homeMubarakBody) : t.homePlanBody;

  return (
    <div className="relative">
      <LocaleLink href={routes.ramadan} className={homeCardClass}>
        <HomeCardIcon />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-muted">{body}</span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-accent">{plan ? t.homeView : t.homePrepare}</span>
      </LocaleLink>
      {close}
    </div>
  );
}
