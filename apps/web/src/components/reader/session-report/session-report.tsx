"use client";

import { useState } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import type { SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";

import type { PlaybackTarget } from "../hooks/use-simulated-playback";
import { PronunciationScore } from "./pronunciation-score";
import { FullRecordingPlayer, LineByLinePlayer } from "./recording-player";
import { SessionStatTiles } from "./session-stat-tiles";

type AudioTab = "full" | "lines";

interface SessionReportProps {
  surahNumber: number;
  stats: SessionStats;
  isChecking: boolean;
  playback: {
    target: PlaybackTarget | null;
    positionSeconds: number;
    toggle: (target: PlaybackTarget) => void;
    stop: () => void;
  };
  className?: string;
}

export function SessionReport({
  surahNumber,
  stats,
  isChecking,
  playback,
  className,
}: SessionReportProps) {
  const text = useUiText();
  const [audioTab, setAudioTab] = useState<AudioTab>("full");

  const hasRecording = stats.elapsedSeconds > 0;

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
        <h2 className="font-heading text-[17px] font-semibold tracking-[-0.01em]">
          {text.report.title}
        </h2>
        <span className="glass rounded-full px-2.5 py-1 text-sm font-medium text-muted tabular-nums">
          {text.report.progress(stats.processedWords, stats.totalWords)}
        </span>
      </div>

      <PronunciationScore stats={stats} isChecking={isChecking} />

      {isChecking && <p className="-mt-2 text-sm leading-normal text-muted">{text.mic.disclaimer}</p>}

      <SessionStatTiles stats={stats} isChecking={isChecking} />

      <div>
        <h3 className="mb-1 font-heading text-[15px] font-semibold">{text.report.audioTitle}</h3>
        <p className="mb-3 text-sm leading-normal text-muted">
          {hasRecording ? text.report.audioReady : text.report.audioEmpty}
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
            durationSeconds={stats.elapsedSeconds}
            positionSeconds={playback.positionSeconds}
            isPlaying={playback.target === "full"}
            onToggle={() => playback.toggle("full")}
          />
        ) : (
          <LineByLinePlayer
            surahNumber={surahNumber}
            perAyah={stats.perAyah}
            isChecking={isChecking}
            playingTarget={playback.target}
            positionSeconds={playback.positionSeconds}
            onToggle={playback.toggle}
          />
        )}
      </div>
    </aside>
  );
}
