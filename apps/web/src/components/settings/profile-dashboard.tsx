"use client";

import { BarChart3 } from "lucide-react";

import { TodayCard } from "@/components/dashboard/today-card";
import { WeekBars } from "@/components/dashboard/week-bars";
import { ListGroup, ListLinkRow } from "@/components/ui/list-group";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useActivityLog } from "@/hooks/use-activity-log";
import { useUiText } from "@/i18n/ui-text/client";
import type { ActivityLog } from "@/lib/activity/activity-log";
import { lastDays } from "@/lib/activity/activity-stats";
import { toLocalDay } from "@/lib/feedback/engagement";

/**
 * The Profile page's dashboard: today and this week, with a link to the full
 * dashboard. Same components and on-device numbers as My dashboard; the
 * server sends a same-size placeholder (the log lives in this browser).
 */
export function ProfileDashboard() {
  const text = useUiText();
  const log = useActivityLog();

  return (
    <section className="flex flex-col gap-3">
      {/* Same heading style as the settings groups below it. */}
      <h2 className="-mb-1.5 px-4 text-[13px] font-semibold text-muted uppercase">{text.dashboard.title}</h2>
      {log ? <ThisWeek log={log} /> : <div aria-hidden="true" className="h-40 animate-pulse rounded-2xl bg-surface" />}
      <ListGroup>
        <ListLinkRow href={routes.dashboard} icon={<BarChart3 aria-hidden="true" className="size-5" />} label={text.auth.myDashboard} />
      </ListGroup>
    </section>
  );
}

/** Only rendered in the browser: "today" is the reader's local date. */
function ThisWeek({ log }: { log: ActivityLog }) {
  const today = toLocalDay(new Date());

  return (
    <div className={layoutClasses.dashboard.topRow}>
      <TodayCard today={log.days[today]} goalMin={log.goalMin} />
      <WeekBars days={lastDays(log, today, 7)} goalMin={log.goalMin} />
    </div>
  );
}
