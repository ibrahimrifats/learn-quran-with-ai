import { Check, Minus, X } from "lucide-react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import {
  ONLINE_ONLY_MODES,
  READER_MODES,
  READER_VIEWS,
  type ReaderMode,
  type ReaderView,
} from "@/lib/reader/reader-types";
import type { SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";

interface ReaderControlsProps {
  mode: ReaderMode;
  view: ReaderView;
  isOffline: boolean;
  stats: SessionStats;
  onModeChange: (mode: ReaderMode) => void;
  onViewChange: (view: ReaderView) => void;
}

const legendPill =
  "glass inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold tabular-nums";

export function ReaderControls({
  mode,
  view,
  isOffline,
  stats,
  onModeChange,
  onViewChange,
}: ReaderControlsProps) {
  const text = useUiText();
  const isChecking = mode !== "read";

  const modeOptions = READER_MODES.map((value) => ({
    value,
    label: text.reader.modes[value],
    highlight: value === "ai",
    disabled: isOffline && ONLINE_ONLY_MODES.includes(value),
  }));

  const viewOptions = READER_VIEWS.map((value) => ({
    value,
    label: text.reader.views[value],
  }));

  return (
    <>
      <div className="flex flex-col items-stretch justify-between gap-x-4 gap-y-2.5 pt-1 pb-3 tablet:flex-row tablet:flex-wrap tablet:items-center">
        <SegmentedControl
          label={text.reader.modeLabel}
          options={modeOptions}
          value={mode}
          onChange={onModeChange}
          className="max-tablet:flex max-tablet:*:flex-1 max-tablet:*:px-1.5"
        />

        <SegmentedControl
          label={text.reader.viewLabel}
          options={viewOptions}
          value={view}
          onChange={onViewChange}
          className="max-tablet:flex max-tablet:*:flex-1 max-tablet:*:px-1.5"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex-[1_1_320px] text-sm leading-normal text-muted">{text.reader.hints[mode]}</p>

        {isChecking && (
          <div aria-label={text.reader.legendLabel} className="flex flex-wrap gap-2">
            <span className={cn(legendPill, "text-ok")}>
              <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
              {text.reader.legend.correct(stats.correct)}
            </span>

            <span className={cn(legendPill, "text-bad")}>
              <X aria-hidden="true" className="size-3.5" strokeWidth={3} />
              {text.reader.legend.wrong(stats.wrong)}
            </span>

            <span className={cn(legendPill, "text-warn")}>
              <Minus aria-hidden="true" className="size-3.5" strokeWidth={3} />
              {text.reader.legend.skipped(stats.skipped)}
            </span>
          </div>
        )}
      </div>
    </>
  );
}
