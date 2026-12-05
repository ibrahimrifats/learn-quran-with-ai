import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import { READER_MODES, READER_VIEWS, type ReaderMode, type ReaderView } from "@/lib/reader/reader-types";

interface ReaderControlsProps {
  mode: ReaderMode;
  view: ReaderView;
  onModeChange: (mode: ReaderMode) => void;
  /** About to pick a mode (hover, focus, press), before the click lands. */
  onModeIntent?: (mode: ReaderMode) => void;
  onViewChange: (view: ReaderView) => void;
}

export function ReaderControls({ mode, view, onModeChange, onModeIntent, onViewChange }: ReaderControlsProps) {
  const text = useUiText();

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
          onOptionIntent={onModeIntent}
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

    </>
  );
}
