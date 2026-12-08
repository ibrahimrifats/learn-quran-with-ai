"use client";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { useUiText } from "@/i18n/ui-text/client";
import { juzOfPage, mushafPage, type PlanSnapshot } from "@/lib/ramadan/plan-math";
import type { PlanDay, RamadanPlan } from "@/lib/ramadan/plan-types";
import { formatDay } from "@/lib/ramadan/ramadan-calendar";
import { cn } from "@/lib/utils";
import type { MushafPagesFile } from "@/types/mushaf";

interface RamadanScheduleProps {
  plan: RamadanPlan;
  snapshot: PlanSnapshot;
  mushaf: MushafPagesFile;
  showLastTenBanner: boolean;
  onReviewPlan: () => void;
}

/** One row per day with its juz range and status (design: mobile 4). Missed days say "Waiting", never in red. */
export function RamadanSchedule({ plan, snapshot, mushaf, showLastTenBanner, onReviewPlan }: RamadanScheduleProps) {
  const t = useUiText().ramadan;
  const locale = useCurrentLocale();
  const todayIndex = snapshot.today?.day ?? 0;
  const daysLeft = Math.max(0, plan.days - Math.max(todayIndex, 1) + 1);

  const juzLabel = (day: PlanDay) => {
    if (day.target === 0) return "";
    const from = juzOfPage(mushafPage(day.fromPage, mushaf.pageCount), mushaf);
    const to = juzOfPage(mushafPage(day.toPage, mushaf.pageCount), mushaf);
    return from === to ? t.fill(t.dayRange, { from }) : t.fill(t.dayRangeMany, { from, to });
  };

  const status = (day: PlanDay) => {
    if (day.status === "rest") return t.statusRest;
    if (day.status === "done") return t.statusDone;
    if (day.status === "missed") return t.statusMissed;
    if (day.status === "upcoming") return t.fill(t.statusUpcoming, { target: day.target });
    return t.fill(t.statusPartial, { read: day.read, target: day.target });
  };

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2">
        {[
          [snapshot.read.toLocaleString(locale), t.pagesRead],
          [(snapshot.total - snapshot.read).toLocaleString(locale), t.pagesLeft],
          [String(daysLeft), t.daysLeft],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-surface p-3">
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            <dt className="text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      {showLastTenBanner && (
        <div className="flex flex-col gap-2 rounded-3xl bg-surface p-5">
          <p className="font-semibold">{t.lastTenBanner}</p>
          <p className="text-sm text-muted">{t.lastTenBannerBody}</p>
          <Button variant="tinted" className="w-fit bg-surface-2" onClick={onReviewPlan}>
            {t.reviewPlan}
          </Button>
        </div>
      )}

      <ol className="flex flex-col gap-2">
        {snapshot.days.map((day) => (
          <li
            key={day.day}
            aria-current={day.day === todayIndex ? "date" : undefined}
            className={cn("flex min-h-16 items-center gap-4 rounded-2xl bg-surface px-4 py-3", day.day === todayIndex && "ring-2 ring-accent")}
          >
            <span className="grid w-10 shrink-0 text-center">
              <span className="text-[10px] font-semibold tracking-wider text-muted uppercase">{t.dayLabel}</span>
              <span className="text-xl font-semibold tabular-nums">{day.day}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{juzLabel(day)}</span>
              <span className="block text-sm text-muted">
                {formatDay(day.date, locale)} · {status(day)}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
