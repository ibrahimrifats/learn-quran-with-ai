"use client";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import type { DayActivity } from "@/lib/activity/activity-log";
import { daySeconds } from "@/lib/activity/activity-stats";
import { formatDuration } from "@/lib/activity/format-duration";

const RING_SIZE = 96;
const STROKE = 9;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Today's minutes against the daily goal, as a ring, with ayat read and practice time. */
export function TodayCard({ today, goalMin }: { today: DayActivity | undefined; goalMin: number }) {
  const text = useUiText();
  const locale = useCurrentLocale();

  const seconds = daySeconds(today);
  const goal = formatDuration(goalMin * 60, locale);
  const done = formatDuration(seconds, locale);
  const progress = Math.min(1, seconds / (goalMin * 60));
  const isGoalReached = progress >= 1;

  return (
    <section aria-labelledby="dashboard-today" className={layoutClasses.dashboard.card}>
      <h2 id="dashboard-today" className="text-[13px] font-semibold text-muted uppercase">
        {text.dashboard.today}
      </h2>

      <div className="mt-3 flex items-center gap-4">
        <div
          role="img"
          aria-label={text.dashboard.goalLabel(done, goal)}
          className="relative grid shrink-0 place-items-center"
          style={{ width: RING_SIZE, height: RING_SIZE }}
        >
          <svg width={RING_SIZE} height={RING_SIZE} className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-surface-2" />
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              className="stroke-accent transition-[stroke-dashoffset] duration-500"
            />
          </svg>
          <span className="text-lg font-bold tabular-nums">{Math.round(progress * 100)}%</span>
        </div>

        <div className="min-w-0">
          <p className="text-[28px] leading-tight font-bold tabular-nums">{done}</p>
          <p className="text-sm text-muted">{isGoalReached ? text.dashboard.goalReached : text.dashboard.goalOf(goal)}</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
        <div>
          <dt className="text-sm text-muted">{text.dashboard.ayatRead}</dt>
          <dd className="text-lg font-semibold tabular-nums">{today?.ayat ?? 0}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{text.dashboard.practice}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatDuration(today?.practiceSec ?? 0, locale)}</dd>
        </div>
      </dl>
    </section>
  );
}
