"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListButtonRow, ListGroup, ListItemRow } from "@/components/ui/list-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useUiText } from "@/i18n/ui-text/client";
import { DAILY_GOALS } from "@/lib/activity/activity-log";
import { clearActivityHistory, saveDailyGoal } from "@/lib/activity/activity-store";
import { formatDuration } from "@/lib/activity/format-duration";

/** Daily goal and Clear history. Clearing asks first: it can't be undone. */
export function DashboardSettings({ goalMin, hasHistory }: { goalMin: number; hasHistory: boolean }) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <>
      <ListGroup title={text.dashboard.settingsTitle}>
        <ListItemRow className="flex-wrap justify-between">
          <span className="text-[16px]">{text.dashboard.dailyGoal}</span>
          <SegmentedControl
            label={text.dashboard.dailyGoal}
            value={String(goalMin)}
            onChange={(value) => saveDailyGoal(Number(value))}
            options={DAILY_GOALS.map((goal) => ({ value: String(goal), label: formatDuration(goal * 60, locale) }))}
          />
        </ListItemRow>
        <ListButtonRow
          icon={<Trash2 aria-hidden="true" className="size-5 text-bad" />}
          label={<span className="text-bad">{text.dashboard.clearHistory}</span>}
          disabled={!hasHistory}
          className="disabled:opacity-40"
          onClick={() => setIsConfirmOpen(true)}
        />
      </ListGroup>

      <p className="px-4 text-sm text-muted">{text.dashboard.howCounted}</p>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={text.dashboard.clearTitle}
        body={text.dashboard.clearBody}
        confirmLabel={text.dashboard.clearConfirm}
        cancelLabel={text.dashboard.cancel}
        isDestructive
        onConfirm={clearActivityHistory}
      />
    </>
  );
}
