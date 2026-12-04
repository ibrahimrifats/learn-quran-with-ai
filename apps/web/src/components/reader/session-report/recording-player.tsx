import { Pause, Play } from "lucide-react";

import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { useUiText } from "@/i18n/ui-text/client";
import { formatDuration } from "@/lib/format";
import type { AyahProgress } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";

import type { PlaybackSegment } from "@/lib/reader/take-clips";

import type { PlaybackTarget } from "../hooks/use-recording-playback";

const WAVEFORM_BAR_HEIGHTS = Array.from({ length: 40 }, (_, index) =>
  Math.round(8 + 28 * Math.abs(Math.sin(index * 0.9) * Math.cos(index * 0.37 + 1))),
);

const playButton =
  "grid flex-none place-items-center rounded-full bg-brand-gradient hover:brightness-107 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:brightness-100";

function PlayIcon({ isPlaying, size }: { isPlaying: boolean; size: string }) {
  const Icon = isPlaying ? Pause : Play;
  return <Icon aria-hidden="true" className={size} fill="currentColor" strokeWidth={0} />;
}

interface FullRecordingPlayerProps {
  durationSeconds: number;
  positionSeconds: number;
  isPlaying: boolean;
  onToggle: () => void;
}

export function FullRecordingPlayer({
  durationSeconds,
  positionSeconds,
  isPlaying,
  onToggle,
}: FullRecordingPlayerProps) {
  const text = useUiText();
  const playedFraction = isPlaying && durationSeconds > 0 ? Math.min(1, positionSeconds / durationSeconds) : 0;

  return (
    <div className="mt-3 rounded-2xl border border-line p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={durationSeconds <= 0}
          aria-label={isPlaying ? text.report.pauseFull : text.report.playFull}
          onClick={onToggle}
          className={cn(playButton, "size-12")}
        >
          <PlayIcon isPlaying={isPlaying} size="size-5" />
        </button>

        <div aria-hidden="true" className="flex h-10 min-w-0 flex-1 items-center gap-0.5">
          {WAVEFORM_BAR_HEIGHTS.map((height, index) => (
            <i
              key={index}
              style={{ height }}
              className={cn(
                "min-w-0.5 flex-1 rounded-[2px] bg-line-2",
                index / WAVEFORM_BAR_HEIGHTS.length < playedFraction && "bg-accent",
              )}
            />
          ))}
        </div>
      </div>

      <div className="mt-2 flex justify-between text-sm text-muted tabular-nums">
        <span>{formatDuration(isPlaying ? positionSeconds : 0)}</span>
        <span>{formatDuration(durationSeconds)}</span>
      </div>
    </div>
  );
}

interface LineStatus {
  label: string;
  tone: "ok" | "bad" | "warn" | "muted";
}

// Text is passed in (not read here) because hooks only work inside components.
function getLineStatus(
  progress: AyahProgress,
  isChecking: boolean,
  status: UiText["report"]["lineStatus"],
): LineStatus {
  if (progress.recordedWords === 0) return { label: status.notRead, tone: "muted" };

  if (!isChecking) {
    const isPartial = progress.recordedWords < progress.totalWords;
    return { label: isPartial ? status.inProgress : status.recorded, tone: "muted" };
  }

  if (progress.wrong > 0) return { label: status.wrong(progress.wrong), tone: "bad" };
  if (progress.skipped > 0) return { label: status.skipped(progress.skipped), tone: "warn" };
  if (progress.recordedWords < progress.totalWords) return { label: status.inProgress, tone: "muted" };

  return { label: status.perfect, tone: "ok" };
}

const TONE_CLASSES: Record<LineStatus["tone"], string> = {
  ok: "text-ok",
  bad: "text-bad",
  warn: "text-warn",
  muted: "text-muted",
};

interface LineByLinePlayerProps {
  surahNumber: number;
  perAyah: AyahProgress[];
  /** Where each ayah is in the recording; an ayah without one cannot be played. */
  clips: Map<number, PlaybackSegment>;
  isChecking: boolean;
  playingTarget: PlaybackTarget | null;
  positionSeconds: number;
  onToggle: (ayahIndex: number) => void;
}

export function LineByLinePlayer({
  surahNumber,
  perAyah,
  clips,
  isChecking,
  playingTarget,
  positionSeconds,
  onToggle,
}: LineByLinePlayerProps) {
  const text = useUiText();

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-line">
      {perAyah.map((progress, ayahIndex) => {
        const reference = `${surahNumber}:${ayahIndex + 1}`;
        const isPlaying = playingTarget === ayahIndex;
        const status = getLineStatus(progress, isChecking, text.report.lineStatus);
        const clip = clips.get(ayahIndex);
        const clipSeconds = clip ? clip.toSeconds - clip.fromSeconds : progress.durationSeconds;

        const duration = isPlaying
          ? `${formatDuration(positionSeconds)} / ${formatDuration(clipSeconds)}`
          : formatDuration(clipSeconds);

        return (
          <div
            key={reference}
            className={cn(
              "flex items-center gap-2.5 border-b border-line py-1.5 pe-3.5 ps-1.5 last:border-b-0",
              isPlaying && "bg-tint",
            )}
          >
            <button
              type="button"
              disabled={!clip}
              aria-label={text.report.hearAyah(reference)}
              onClick={() => onToggle(ayahIndex)}
              className={cn(playButton, "size-11")}
            >
              <PlayIcon isPlaying={isPlaying} size="size-[18px]" />
            </button>

            <div className="min-w-0 flex-1">
              <b className="block text-sm font-semibold">{text.report.ayah(reference)}</b>
              <span className={cn("text-sm font-semibold", TONE_CLASSES[status.tone])}>{status.label}</span>
            </div>

            <span className="text-sm text-muted tabular-nums">{duration}</span>
          </div>
        );
      })}
    </div>
  );
}
