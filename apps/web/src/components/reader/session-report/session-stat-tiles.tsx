import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { useUiText } from "@/i18n/ui-text/client";
import { formatDuration } from "@/lib/format";
import type { SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";

const SLOW_WPM = 30;
const FAST_WPM = 70;

interface StatTileProps {
  value: React.ReactNode;
  unit?: string;
  label: string;
  tone?: "ok" | "bad";
}

function StatTile({ value, unit, label, tone }: StatTileProps) {
  return (
    <div className="rounded-[14px] border border-line px-3.5 py-3">
      <div
        className={cn(
          "text-[26px] leading-[1.1] font-bold tracking-[-0.02em] tabular-nums",
          tone === "ok" && "text-ok",
          tone === "bad" && "text-bad",
        )}
      >
        {value}
        {unit && <small className="ms-1 text-sm font-medium tracking-normal text-muted">{unit}</small>}
      </div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

function getPaceLabel(stats: SessionStats, pace: UiText["report"]["pace"]) {

  if (!stats.processedWords) return pace.notStarted;
  if (stats.wordsPerMinute < SLOW_WPM) return pace.slow;
  if (stats.wordsPerMinute > FAST_WPM) return pace.fast;
  return pace.steady;
}

interface SessionStatTilesProps {
  stats: SessionStats;
  isChecking: boolean;
}

export function SessionStatTiles({ stats, isChecking }: SessionStatTilesProps) {
  const text = useUiText();
  const hasCheckedWords = isChecking && stats.processedWords > 0;
  const checkedValue = (count: number) => (hasCheckedWords ? count : "—");

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <StatTile
          value={stats.processedWords ? stats.wordsPerMinute : "—"}
          unit={text.report.wpmUnit}
          label={text.report.speed(getPaceLabel(stats, text.report.pace))}
        />
        <StatTile value={formatDuration(stats.elapsedSeconds)} label={text.report.totalTime} />
        <StatTile value={checkedValue(stats.correct)} label={text.report.correctWords} tone="ok" />
        <StatTile value={checkedValue(stats.wrong)} label={text.report.wrongWords} tone="bad" />
      </div>

      <p className="-mt-2 flex items-center gap-2 text-sm text-muted">
        <span>{text.report.skippedWords}</span>
        <b className="font-semibold text-warn">{checkedValue(stats.skipped)}</b>
      </p>
    </>
  );
}
