"use client";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import type { ActivityLog } from "@/lib/activity/activity-log";
import { activityLevel, ACTIVE_DAY_SEC, lastDays } from "@/lib/activity/activity-stats";
import { formatDuration } from "@/lib/activity/format-duration";
import { cn } from "@/lib/utils";

/** Phones show the last 13 weeks; tablet and up show 26. */
const PHONE_WEEKS = 13;
const WIDE_WEEKS = 26;

const LEVEL_CLASS = ["bg-surface-2", "bg-accent/25", "bg-accent/50", "bg-accent/75", "bg-accent"] as const;

/**
 * A heatmap of recent days, one column per 7 days, today at the end. Shades
 * follow the daily goal (activity-stats.ts). The grid is decoration for
 * sighted readers; screen readers get the one-line summary instead.
 * 26 weeks of 7 days = 182 small divs: cheap to render.
 */
export function ActivityCalendar({ log, today }: { log: ActivityLog; today: string }) {
  const text = useUiText();
  const locale = useCurrentLocale();

  const days = lastDays(log, today, WIDE_WEEKS * 7);
  const weeks = Array.from({ length: WIDE_WEEKS }, (_, index) => days.slice(index * 7, index * 7 + 7));
  const activeCount = (count: number) => days.slice(-count * 7).filter((entry) => entry.sec >= ACTIVE_DAY_SEC).length;
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });

  return (
    <section aria-labelledby="dashboard-calendar" className={layoutClasses.dashboard.card}>
      <h2 id="dashboard-calendar" className="text-[13px] font-semibold text-muted uppercase">
        {text.dashboard.calendarTitle}
      </h2>
      <p className="mt-1 text-sm text-muted">
        <span className="tablet:hidden">{text.dashboard.calendarSummary(activeCount(PHONE_WEEKS), PHONE_WEEKS)}</span>
        <span className="max-tablet:hidden">{text.dashboard.calendarSummary(activeCount(WIDE_WEEKS), WIDE_WEEKS)}</span>
      </p>

      <div aria-hidden="true" className="mt-3 flex justify-end gap-0.75">
        {weeks.map((week, index) => (
          <div key={week[0]?.day} className={cn("flex flex-col gap-0.75", index < WIDE_WEEKS - PHONE_WEEKS && "max-tablet:hidden")}>
            {week.map((entry) => (
              <span
                key={entry.day}
                title={`${dateFormat.format(new Date(`${entry.day}T00:00:00Z`))}: ${formatDuration(entry.sec, locale)}`}
                className={cn(
                  "size-4.5 rounded-sm",
                  LEVEL_CLASS[activityLevel(entry.sec, log.goalMin)],
                  entry.day === today && "ring-2 ring-accent/60",
                )}
              />
            ))}
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="mt-2 flex items-center justify-end gap-1 text-xs text-muted">
        <span className="me-1">{text.dashboard.less}</span>
        {LEVEL_CLASS.map((levelClass) => (
          <span key={levelClass} className={cn("size-3 rounded-[3px]", levelClass)} />
        ))}
        <span className="ms-1">{text.dashboard.more}</span>
      </div>
    </section>
  );
}
