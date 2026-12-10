"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import type { SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";

import { segmentsSeconds, type PlaybackSegment } from "@/lib/reader/take-clips";

import type { PlaybackTarget } from "../hooks/use-recording-playback";
import { PronunciationScore } from "./pronunciation-score";
import { FullRecordingPlayer, LineByLinePlayer } from "./recording-player";
import { SessionStatTiles } from "./session-stat-tiles";

type AudioTab = "full" | "lines";

interface SessionReportProps {
  surahNumber: number;
  stats: SessionStats;
  isChecking: boolean;
  /** A take is running: the statistics wait until it ends. */
  isLocked: boolean;
  playback: {
    target: PlaybackTarget | null;
    positionSeconds: number;
    toggle: (target: PlaybackTarget) => void;
    stop: () => void;
  };
  recording: {
    fullSegments: PlaybackSegment[];
    clips: Map<number, PlaybackSegment>;
    isUnavailable: boolean;
  };
  /** Clears the whole session (every ayah); the mic bar's button only repeats one ayah. */
  onStartOver: () => void;
  className?: string;
}

export function SessionReport({
  surahNumber,
  stats,
  isChecking,
  isLocked,
  playback,
  recording,
  onStartOver,
  className,
}: SessionReportProps) {
  const text = useUiText();
  const [audioTab, setAudioTab] = useState<AudioTab>("full");

  const hasRecording = recording.fullSegments.length > 0;
  const audioMessage = hasRecording
    ? text.report.audioReady
    : recording.isUnavailable
      ? text.report.audioUnavailable
      : text.report.audioEmpty;

  const handleAudioTabChange = (tab: AudioTab) => {
    playback.stop();
    setAudioTab(tab);
  };

  const audioTabOptions = (["full", "lines"] as const).map((value) => ({
    value,
    label: text.report.audioTabs[value],
  }));

  return (
    <aside
      aria-label={text.report.title}
      className={cn(
        "flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-4 tablet:rounded-3xl tablet:p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-[17px] font-semibold tracking-[-0.01em]">{text.report.title}</h2>
        <span className="glass rounded-full px-2.5 py-1 text-sm font-medium text-muted tabular-nums">
          {text.report.progress(stats.processedWords, stats.totalWords)}
        </span>
      </div>

      {/* Said once when a take starts and the statistics lock. */}
      <p aria-live="polite" className={cn("text-sm font-medium text-accent", !isLocked && "sr-only")}>
        {isLocked ? text.mic.statsLocked : ""}
      </p>

      {/* Locked while reciting: dimmed and out of reach (inert), but kept in
          place at full height, so the panel never jumps when the take ends. */}
      <div
        inert={isLocked}
        className={cn("flex flex-col gap-5 transition-opacity duration-300", isLocked && "opacity-35 select-none")}
      >
      <PronunciationScore stats={stats} isChecking={isChecking} />

      {isChecking && <p className="-mt-2 text-sm leading-normal text-muted">{text.mic.disclaimer}</p>}

      <SessionStatTiles stats={stats} isChecking={isChecking} />

      <div>
        <h3 className="mb-1 font-heading text-[15px] font-semibold">{text.report.audioTitle}</h3>
        <p className="mb-3 text-sm leading-normal text-muted">
          {audioMessage}
        </p>

        <SegmentedControl
          label={text.report.audioViewLabel}
          options={audioTabOptions}
          value={audioTab}
          onChange={handleAudioTabChange}
          stretch
        />

        {audioTab === "full" ? (
          <FullRecordingPlayer
            durationSeconds={segmentsSeconds(recording.fullSegments)}
            positionSeconds={playback.positionSeconds}
            isPlaying={playback.target === "full"}
            onToggle={() => playback.toggle("full")}
          />
        ) : (
          <LineByLinePlayer
            surahNumber={surahNumber}
            perAyah={stats.perAyah}
            clips={recording.clips}
            isChecking={isChecking}
            playingTarget={playback.target}
            positionSeconds={playback.positionSeconds}
            onToggle={playback.toggle}
          />
        )}
      </div>

      {isChecking && stats.processedWords > 0 && (
        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-center rounded-full px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <RotateCcw aria-hidden="true" className="size-4" strokeWidth={2} />
          {text.mic.startOverSurah}
        </button>
      )}
      </div>
    </aside>
  );
}
