"use client";

import { Move, RotateCcw } from "lucide-react";
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";

import { useUiText } from "@/i18n/ui-text/client";
import type { CardOptions, CardVerse } from "@/lib/verse-cards/card-types";
import {
  DEFAULT_TEXT_OFFSETS,
  hasCustomOffsets,
  MOVABLE_PARTS,
  nudgeOffset,
  snapToCenter,
  type MovablePart,
  type TextOffsets,
} from "@/lib/verse-cards/text-positions";
import { cn } from "@/lib/utils";

import type { CardTemplate } from "./card-registry";
import { FittedCardFrame } from "./fitted-card-frame";

interface DraggableCardPreviewProps {
  template: CardTemplate;
  verse: CardVerse;
  options: CardOptions;
  onOffsetsChange: (offsets: TextOffsets) => void;
  className?: string;
}

/**
 * Interactive preview of the selected card where the reader can drag the
 * Arabic text, translation, or reference directly on the card (with centre
 * snap guides), or move the active part with keyboard arrow keys.
 */
export const DraggableCardPreview = forwardRef<HTMLDivElement, DraggableCardPreviewProps>(function DraggableCardPreview(
  { template, verse, options, onOffsetsChange, className },
  ref,
) {
  const t = useUiText().verseCards;
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => cardRef.current as HTMLDivElement);

  const [activePart, setActivePart] = useState<MovablePart>("arabic");
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const dragRef = useRef<{
    part: MovablePart;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);

  const updatePart = useCallback(
    (part: MovablePart, nextOffset: { x: number; y: number }, withSnap: boolean) => {
      if (withSnap) {
        const snapped = snapToCenter(nextOffset);
        setSnapGuides({ x: snapped.snappedX, y: snapped.snappedY });
        onOffsetsChange({ ...options.offsets, [part]: snapped.offset });
      } else {
        onOffsetsChange({ ...options.offsets, [part]: nextOffset });
      }
    },
    [onOffsetsChange, options.offsets],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const target = event.target as HTMLElement | null;
    const hit = target?.closest<HTMLElement>("[data-movable-part]");
    const part = (hit?.dataset.movablePart as MovablePart | undefined) ?? activePart;
    setActivePart(part);

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      part,
      startX: event.clientX,
      startY: event.clientY,
      originX: options.offsets[part].x,
      originY: options.offsets[part].y,
      width: rect.width,
      height: rect.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (event.clientX - drag.startX) / drag.width;
    const dy = (event.clientY - drag.startY) / drag.height;
    updatePart(drag.part, { x: drag.originX + dx, y: drag.originY + dy }, true);
  };

  const endDrag = () => {
    dragRef.current = null;
    setSnapGuides({ x: false, y: false });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const nudged = nudgeOffset(options.offsets[activePart], event.key, event.shiftKey);
    if (!nudged) return;
    event.preventDefault();
    updatePart(activePart, nudged, false);
  };

  const isCustom = hasCustomOffsets(options.offsets);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        ref={stageRef}
        tabIndex={0}
        role="application"
        aria-label={t.moveTextHint}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
        className="relative mx-auto w-full max-w-[360px] cursor-grab touch-none overflow-hidden rounded-2xl ring-1 ring-line-2 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <FittedCardFrame ref={cardRef} template={template} verse={verse} options={options} />

        {/* Centre snap guide lines shown while dragging near the horizontal or vertical centre. */}
        {snapGuides.x && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-s border-dashed border-accent/90"
          />
        )}
        {snapGuides.y && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 border-t border-dashed border-accent/90"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={t.movePartLabel}>
          <Move aria-hidden="true" className="me-1 size-4 text-muted" />
          {MOVABLE_PARTS.map((part) => (
            <button
              key={part}
              type="button"
              role="radio"
              aria-checked={activePart === part}
              onClick={() => setActivePart(part)}
              className={cn(
                "min-h-9 rounded-full px-3 text-xs font-medium transition-colors",
                activePart === part ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text",
              )}
            >
              {t.movableParts[part]}
            </button>
          ))}
        </div>

        {isCustom && (
          <button
            type="button"
            onClick={() => onOffsetsChange(DEFAULT_TEXT_OFFSETS)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-xs font-medium text-text hover:bg-line"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            {t.resetPosition}
          </button>
        )}
      </div>
      <p className="text-xs text-muted">{t.moveTextHint}</p>
    </div>
  );
});
