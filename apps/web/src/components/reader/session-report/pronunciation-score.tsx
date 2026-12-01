import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { useUiText } from "@/i18n/ui-text/client";
import type { SessionStats } from "@/lib/reader/session-stats";

const RING_RADIUS = 15.9155;

interface PronunciationScoreProps {
  stats: SessionStats;
  isChecking: boolean;
}

function getPronunciationNote(
  stats: SessionStats,
  isChecking: boolean,
  notes: UiText["report"]["pronunciationNotes"],
) {
  const score = stats.pronunciationPercent ?? 0;

  if (!stats.processedWords) return notes.notStarted;
  if (!isChecking) return notes.readMode;
  if (score >= 90) return notes.excellent;
  if (score >= 75) return notes.good;
  return notes.practice;
}

export function PronunciationScore({ stats, isChecking }: PronunciationScoreProps) {
  const text = useUiText();
  const score = isChecking ? stats.pronunciationPercent : null;

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-surface-2 p-4">
      <div className="relative size-[76px] flex-none">
        <svg viewBox="0 0 36 36" aria-hidden="true" className="block size-full -rotate-90">
          <circle cx="18" cy="18" r={RING_RADIUS} fill="none" stroke="var(--line-2)" strokeWidth="3.2" />
          <circle
            cx="18"
            cy="18"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${score ?? 0} 100`}
            className="transition-[stroke-dasharray] duration-500"
          />
        </svg>

        <b className="absolute inset-0 grid place-items-center font-heading text-lg font-bold tracking-[-0.02em] tabular-nums">
          {score === null ? "—" : `${score}%`}
        </b>
      </div>

      <div>
        <b className="block text-base font-semibold">{text.report.pronunciation}</b>
        <span className="mt-1 block text-sm leading-normal text-muted">
          {getPronunciationNote(stats, isChecking, text.report.pronunciationNotes)}
        </span>
      </div>
    </div>
  );
}
