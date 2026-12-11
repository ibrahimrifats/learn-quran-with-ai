"use client";

import { BarChart3 } from "lucide-react";

import { LocaleLink, useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { useActivityLog } from "@/hooks/use-activity-log";
import { useUiText } from "@/i18n/ui-text/client";
import type { ActivityLog } from "@/lib/activity/activity-log";
import { currentStreak, lastDays, longestStreak, monthSeconds } from "@/lib/activity/activity-stats";
import { formatDuration } from "@/lib/activity/format-duration";
import { toLocalDay } from "@/lib/feedback/engagement";

import { ActivityCalendar } from "./activity-calendar";
import { DashboardSettings } from "./dashboard-settings";
import { InviteCard } from "./invite-card";
import { RecentActivity, type DashboardSurah } from "./recent-activity";
import { StatTiles } from "./stat-tiles";
import { TodayCard } from "./today-card";
import { WeekBars } from "./week-bars";

/**
 * My dashboard: reading time, streaks and recent activity from this device
 * (synced with the account when signed in), then invites and points.
 * The server sends a placeholder; everything appears in the browser, from
 * localStorage and today's local date, so the page HTML is the same for
 * everyone (cacheable) and there is no hydration mismatch.
 */
export function DashboardView({ surahs }: { surahs: DashboardSurah[] }) {
  const log = useActivityLog();

  if (!log) return <div aria-hidden="true" className="h-72 animate-pulse rounded-2xl bg-surface" />;

  const hasHistory = log.totalSec > 0 || log.recent.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {hasHistory ? <DashboardContent log={log} surahs={surahs} /> : <EmptyDashboard />}
      <InviteCard />
      <DashboardSettings goalMin={log.goalMin} hasHistory={hasHistory} />
    </div>
  );
}

function DashboardContent({ log, surahs }: { log: ActivityLog; surahs: DashboardSurah[] }) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const today = toLocalDay(new Date());

  return (
    <>
      <div className={layoutClasses.dashboard.topRow}>
        <TodayCard today={log.days[today]} goalMin={log.goalMin} />
        <WeekBars days={lastDays(log, today, 7)} goalMin={log.goalMin} />
      </div>

      <StatTiles
        tiles={[
          { id: "streak", icon: "streak", label: text.dashboard.currentStreak, value: text.dashboard.days(currentStreak(log, today)) },
          { id: "best", icon: "best", label: text.dashboard.longestStreak, value: text.dashboard.days(longestStreak(log)) },
          { id: "month", icon: "month", label: text.dashboard.thisMonth, value: formatDuration(monthSeconds(log, today), locale) },
          { id: "total", icon: "total", label: text.dashboard.allTime, value: formatDuration(log.totalSec, locale) },
        ]}
      />

      <ActivityCalendar log={log} today={today} />

      {log.recent.length > 0 && <RecentActivity entries={log.recent} surahs={surahs} today={today} />}
    </>
  );
}

function EmptyDashboard() {
  const text = useUiText();

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface px-6 py-12 text-center">
      <BarChart3 aria-hidden="true" className="size-8 text-accent" />
      <p className="text-[17px] font-semibold">{text.dashboard.emptyTitle}</p>
      <p className="text-[15px] text-muted">{text.dashboard.emptyBody}</p>
      <Button asChild variant="fill" className="mt-3">
        <LocaleLink href={routes.surahList}>{text.dashboard.startReading}</LocaleLink>
      </Button>
    </div>
  );
}
