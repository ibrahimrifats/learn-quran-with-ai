"use client";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import type { DayTotal } from "@/lib/activity/activity-stats";
import { formatDuration } from "@/lib/activity/format-duration";
import { cn } from "@/lib/utils";

const dayDate = (day: string) => new Date(`${day}T00:00:00Z`);

/**
 * The last 7 days as bars, today last. Scaled to the goal or the busiest
 * day, whichever is larger, with a dashed goal line. A list, so screen
 * readers hear "Monday: 12 min" for each day; the bars themselves are
 * hidden from them. In RTL the flex row flips, so today stays at the end.
 */
export function WeekBars({ days, goalMin }: { days: DayTotal[]; goalMin: number }) {
  const text = useUiText();
  const locale = useCurrentLocale();

  const goalSec = goalMin * 60;
  const scale = Math.max(goalSec, ...days.map((entry) => entry.sec));
  const weekTotal = days.reduce((sum, entry) => sum + entry.sec, 0);
  // Days are UTC-midnight dates of local days, so format them in UTC too.
  const narrow = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });

  return (
    <section aria-labelledby="dashboard-week" className={layoutClasses.dashboard.card}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="dashboard-week" className="text-[13px] font-semibold text-muted uppercase">
          {text.dashboard.thisWeek}
        </h2>
        <span className="text-lg font-bold tabular-nums">{formatDuration(weekTotal, locale)}</span>
      </div>

      <div className="relative mt-4 h-32">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-accent/40"
          // 20px = the weekday label (16px) and its gap (4px) under each bar.
          style={{ bottom: `calc(20px + (100% - 20px) * ${goalSec / scale})` }}
        />
        <ol aria-label={text.dashboard.weekChartLabel} className="flex h-full items-end gap-2">
          {days.map((entry, index) => {
            const isToday = index === days.length - 1;
            const date = dayDate(entry.day);
            return (
              <li key={entry.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="sr-only">
                  {long.format(date)}: {formatDuration(entry.sec, locale)}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "w-full max-w-8 rounded-md transition-[height] duration-500",
                    entry.sec >= goalSec ? "bg-accent" : "bg-accent/45",
                    entry.sec === 0 && "bg-surface-2",
                  )}
                  style={{ height: `max(4px, calc((100% - 20px) * ${entry.sec / scale}))` }}
                />
                <span aria-hidden="true" className={cn("h-4 text-xs text-muted", isToday && "font-bold text-text")}>
                  {narrow.format(date)}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
