"use client";

import { Move, RotateCcw } from "lucide-react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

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

interface SelectionBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Interactive preview of the selected card where the reader can click or drag
 * the Arabic text, translation, or reference directly on the card.
 *
 * Clicking a movable block shows a crisp selection border (with corner handles)
 * rendered as an overlay outside the card DOM so it never appears in exported PNGs.
 */
export const DraggableCardPreview = forwardRef<HTMLDivElement, DraggableCardPreviewProps>(function DraggableCardPreview(
  { template, verse, options, onOffsetsChange, className },
  ref,
) {
  const t = useUiText().verseCards;
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => cardRef.current as HTMLDivElement);

  const [selectedPart, setSelectedPart] = useState<MovablePart | null>(null);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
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

  const measureSelection = useCallback(() => {
    const stage = stageRef.current;
    const card = cardRef.current;
    if (!stage || !card || !selectedPart) {
      setSelectionBox(null);
      return;
    }
    const target = card.querySelector<HTMLElement>(`[data-movable-part="${selectedPart}"]`);
    if (!target) {
      setSelectionBox(null);
      return;
    }
    const stageRect = stage.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    if (targetRect.width <= 0 || targetRect.height <= 0) {
      setSelectionBox(null);
      return;
    }
    const pad = 6;
    setSelectionBox({
      left: Math.max(2, targetRect.left - stageRect.left - pad),
      top: Math.max(2, targetRect.top - stageRect.top - pad),
      width: Math.min(stageRect.width - 4, targetRect.width + pad * 2),
      height: Math.min(stageRect.height - 4, targetRect.height + pad * 2),
    });
  }, [selectedPart]);

  useEffect(() => {
    const id = requestAnimationFrame(measureSelection);
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return () => cancelAnimationFrame(id);
    const observer = new ResizeObserver(measureSelection);
    observer.observe(stage);
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
    };
  }, [measureSelection, template, verse, options]);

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
    const hitPart = hit?.dataset.movablePart as MovablePart | undefined;

    // Clicking empty card background clears the selection border.
    if (!hitPart) {
      setSelectedPart(null);
      return;
    }

    setSelectedPart(hitPart);
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    dragRef.current = {
      part: hitPart,
      startX: event.clientX,
      startY: event.clientY,
      originX: options.offsets[hitPart].x,
      originY: options.offsets[hitPart].y,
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
    if (event.key === "Escape") {
      setSelectedPart(null);
      return;
    }
    const part = selectedPart ?? "arabic";
    const nudged = nudgeOffset(options.offsets[part], event.key, event.shiftKey);
    if (!nudged) return;
    event.preventDefault();
    if (!selectedPart) setSelectedPart(part);
    updatePart(part, nudged, false);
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

        {/* Selection border overlay (outside cardRef so it never appears in exported PNGs). */}
        {selectedPart && selectionBox && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-lg border-2 border-dashed border-accent bg-accent/5 transition-[left,top,width,height] duration-75"
            style={{
              left: selectionBox.left,
              top: selectionBox.top,
              width: selectionBox.width,
              height: selectionBox.height,
            }}
          >
            <span className="absolute -start-1.5 -top-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
            <span className="absolute -end-1.5 -top-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
            <span className="absolute -start-1.5 -bottom-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
            <span className="absolute -end-1.5 -bottom-1.5 size-2.5 rounded-full border-2 border-accent bg-surface" />
            <span className="absolute -top-6 start-0 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-on-accent shadow">
              {t.movableParts[selectedPart]}
            </span>
          </div>
        )}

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
              aria-checked={selectedPart === part}
              onClick={() => setSelectedPart((current) => (current === part ? null : part))}
              className={cn(
                "min-h-9 rounded-full px-3 text-xs font-medium transition-colors",
                selectedPart === part ? "bg-accent text-on-accent" : "bg-surface-2 text-muted hover:text-text",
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
