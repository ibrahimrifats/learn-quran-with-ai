"use client";

import { Moon, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useId, useSyncExternalStore } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { daysBetween } from "@/lib/ramadan/dates";
import { ramadanHomeCardStore } from "@/lib/ramadan/plan-store";
import { daysUntilRamadan, isRamadanSeason, isSnoozed, RAMADAN } from "@/lib/ramadan/ramadan-calendar";

import { useNowMinute, useRamadanPlan, useToday } from "./use-has-ramadan-plan";

// With a plan, today's numbers need the plan maths and page map: loaded only then.
const RamadanHomeToday = dynamic(() => import("./ramadan-home-today").then((module) => module.RamadanHomeToday), { ssr: false });

/**
 * Floating lavender-to-warm-peach pill from `Noor Quran Home.html` ("Popups ·
 * Ramadan progress") so it stands out cleanly in both dark and light themes.
 */
export const homeCardShellClass =
  "relative mx-auto flex w-full max-w-[600px] items-center gap-2.5 overflow-hidden rounded-[32px] border border-white/70 p-2.5 text-[#1B1030] shadow-[0_18px_50px_rgba(20,8,50,0.42),inset_0_2px_0_rgba(255,255,255,0.8),inset_0_-1px_0_rgba(60,30,110,0.08)] tablet:gap-3.5 tablet:rounded-[40px] tablet:p-3 tablet:ps-3.5 [background:radial-gradient(90%_160%_at_0%_0%,#C9B8FF_0%,rgba(201,184,255,0)_62%),radial-gradient(70%_150%_at_55%_120%,#FFFFFF_0%,rgba(255,255,255,0)_70%),radial-gradient(80%_170%_at_100%_0%,#FFD28A_0%,rgba(255,210,138,0)_60%),radial-gradient(70%_140%_at_100%_100%,#FFA977_0%,rgba(255,169,119,0)_65%),#F7F3FF]";

export const homeCardCtaClass =
  "inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#1B1030] px-4 text-sm font-semibold text-white no-underline shadow-[0_6px_16px_rgba(27,16,48,0.32)] transition-transform active:scale-[0.97] tablet:h-11 tablet:px-5 tablet:text-[15px]";

export function HomeCardRing({ percent = 12 }: { percent?: number }) {
  const gradId = useId();
  const clamped = Math.min(100, Math.max(0, Math.round(percent)));
  return (
    <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-white/75 text-[#1B1030] shadow-[0_4px_14px_rgba(60,30,110,0.18),inset_0_1px_0_#fff] tablet:size-14">
      <svg viewBox="0 0 36 36" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7C5CFF" />
            <stop offset="1" stopColor="#FF8A3D" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(27,16,48,0.10)" strokeWidth="2.6" />
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${clamped} 100`}
        />
      </svg>
      <Moon aria-hidden="true" className="relative size-5 tablet:size-5.5" />
    </span>
  );
}

/**
 * Home: the Ramadan / Quran plan floating pill (`Noor Quran Home.html`).
 * Always available year-round; shows countdown before Ramadan, Today's
 * progress once a plan is active, and neutral wording outside Ramadan.
 * Closing hides it for 24 hours.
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
      className="grid size-8 shrink-0 place-items-center rounded-full bg-white/60 text-[#1B1030] transition-colors hover:bg-white/85 tablet:size-9"
    >
      <X aria-hidden="true" className="size-4" strokeWidth={2.4} />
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
    <div role="status" className={homeCardShellClass}>
      <HomeCardRing percent={plan ? 25 : 12} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-base font-semibold tracking-tight text-[#1B1030] tablet:text-[17px]">{title}</p>
        <p className="truncate text-[13px] text-[#5A4C78] tablet:text-sm">{body}</p>
      </div>
      <LocaleLink href={routes.ramadan} className={homeCardCtaClass}>
        {plan ? t.homeView : t.homePrepare}
      </LocaleLink>
      {close}
    </div>
  );
}
