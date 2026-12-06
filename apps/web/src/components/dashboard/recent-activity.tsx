"use client";

import { BookOpen, EyeOff, Mic } from "lucide-react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { ListGroup, ListLinkRow } from "@/components/ui/list-group";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import type { ActivityKind, RecentEntry } from "@/lib/activity/activity-log";
import { daysBetween } from "@/lib/feedback/engagement";
import { formatDuration } from "@/lib/activity/format-duration";
import type { SurahSummary } from "@/types/quran";

export type DashboardSurah = Pick<SurahSummary, "number" | "slug" | "nameTransliterated">;

const ICONS: Record<ActivityKind, typeof BookOpen> = { read: BookOpen, ai: Mic, memorize: EyeOff };

const HREFS: Record<ActivityKind, (slug: string) => string> = {
  read: routes.surah,
  ai: routes.surahWithAi,
  memorize: routes.surahMemorize,
};

/** Within a week: "today", "yesterday", "3 days ago" (Intl, so in every language). Older: a date. */
function relativeDay(day: string, today: string, locale: string) {
  const ago = daysBetween(day, today);
  if (ago < 7) return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-ago, "day");
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

/** The last sessions, newest first. Each row reopens that surah in the same tab (Read, Read with AI, Memorize). */
export function RecentActivity({ entries, surahs, today }: { entries: RecentEntry[]; surahs: DashboardSurah[]; today: string }) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const byNumber = new Map(surahs.map((surah) => [surah.number, surah]));

  return (
    <ListGroup title={text.dashboard.recentTitle}>
      {entries.map((entry) => {
        const surah = byNumber.get(entry.surah);
        if (!surah) return null;
        const Icon = ICONS[entry.kind];

        return (
          <ListLinkRow
            key={`${entry.surah}-${entry.kind}-${entry.at}`}
            href={HREFS[entry.kind](surah.slug)}
            icon={<Icon aria-hidden="true" className="size-5" />}
            label={
              <>
                <span className="block truncate">{surah.nameTransliterated}</span>
                <span className="block text-sm text-muted">
                  {text.reader.modes[entry.kind]} · {formatDuration(entry.sec, locale)}
                </span>
              </>
            }
            detail={relativeDay(entry.day, today, locale)}
          />
        );
      })}
    </ListGroup>
  );
}
