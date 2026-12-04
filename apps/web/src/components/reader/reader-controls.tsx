import { Check, Minus, X } from "lucide-react";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import { READER_MODES, READER_VIEWS, type ReaderMode, type ReaderView } from "@/lib/reader/reader-types";
import type { SessionStats } from "@/lib/reader/session-stats";
import { cn } from "@/lib/utils";

interface ReaderControlsProps {
  mode: ReaderMode;
  view: ReaderView;
  stats: SessionStats;
  onModeChange: (mode: ReaderMode) => void;
  onViewChange: (view: ReaderView) => void;
}

const legendPill = "glass inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold tabular-nums";

export function ReaderControls({ mode, view, stats, onModeChange, onViewChange }: ReaderControlsProps) {
  const text = useUiText();
  const isChecking = mode !== "read";

  const modeOptions = READER_MODES.map((value) => ({
    value,
    label: text.reader.modes[value],
    highlight: value === "ai",
  }));

  const viewOptions = READER_VIEWS.map((value) => ({
    value,
    label: text.reader.views[value],
  }));

  return (
    <>
      {/* Design: the reading mode is a full-width segmented control under the title. */}
      <div className="flex items-center gap-2 pb-4">
        <SegmentedControl
          label={text.reader.modeLabel}
          options={modeOptions}
          value={mode}
          onChange={onModeChange}
          stretch
          className="min-w-0 flex-1 *:px-1.5"
        />

        <SegmentedControl
          label={text.reader.viewLabel}
          options={viewOptions}
          value={view}
          onChange={onViewChange}
          className="shrink-0 max-tablet:hidden"
        />
      </div>

      {/* Phones: List / Flow on its own row, so the three modes keep their width. */}
      <SegmentedControl
        label={text.reader.viewLabel}
        options={viewOptions}
        value={view}
        onChange={onViewChange}
        stretch
        className="mb-4 tablet:hidden"
      />

      {/* Word counts only while the AI checks words; Read mode shows nothing here. */}
      {isChecking && (
        <div aria-label={text.reader.legendLabel} className="mb-5 flex flex-wrap gap-2">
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
    </>
  );
}
