"use client";

import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef } from "react";

import { hasCardOverflow } from "@/lib/verse-cards/card-overflow";
import { ARABIC_FONT_CSS, TRANSLATION_FONT_CSS, type CardOptions, type CardVerse } from "@/lib/verse-cards/card-types";
import { scopeSvgIds } from "@/lib/verse-cards/template-engine";
import { applyOffsetsToDom } from "@/lib/verse-cards/text-positions";
import { cn } from "@/lib/utils";

import { AYAH_CANVAS_MIN_SCALE } from "./ayah-canvas/ayah-canvas-template";
import type { CardTemplate } from "./card-registry";

interface CardFrameProps {
  template: CardTemplate;
  verse: CardVerse;
  options: CardOptions;
  /** On-screen width in CSS px; the card is drawn at its design size and scaled to this. */
  displayWidth: number;
  /** Told whether the text still overflows after fitting (suggest 9:16 or a shorter ayah). */
  onOverflowChange?: (isOverflowing: boolean) => void;
  className?: string;
}

/** Step for the measured fit: 6% smaller each try, at most ~24 tries from 1.25× to the minimum. */
const SHRINK = 0.94;

/**
 * One card, exactly as it will be exported. The card's DOM is always its
 * design size (1080 px wide for Noor cards, 432 for AyahCanvas); only the
 * wrapper is scaled with a CSS transform. The export captures the inner node
 * (ref), so what the reader sees is what downloads.
 *
 * The HTML comes from our own templates with every value escaped
 * (template-engine.ts), so writing it with innerHTML is safe.
 */
export const CardFrame = forwardRef<HTMLDivElement, CardFrameProps>(function CardFrame(
  { template, verse, options, displayWidth, onOverflowChange, className },
  ref,
) {
  const cardRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => cardRef.current as HTMLDivElement);
  const scope = useId().replace(/[^a-zA-Z0-9]/g, "");

  const width = template.width;
  const height = template.height(options.ratio);
  const scale = displayWidth / width;
  const arabicFont = ARABIC_FONT_CSS[options.arabicFont];
  const translationFont = TRANSLATION_FONT_CSS[options.translationFont];

  useLayoutEffect(() => {
    const node = cardRef.current;
    if (!node) return;

    const draw = () => {
      let textScale = template.initialScale(verse, options);
      node.innerHTML = scopeSvgIds(template.render(verse, options, textScale), scope);
      if (template.fitting === "measure") {
        while (hasCardOverflow(node.firstElementChild) && textScale > AYAH_CANVAS_MIN_SCALE) {
          textScale = Math.max(AYAH_CANVAS_MIN_SCALE, textScale * SHRINK);
          node.innerHTML = scopeSvgIds(template.render(verse, options, textScale), scope);
        }
      }
      applyOffsetsToDom(node, verse, options.offsets, width, height);
      onOverflowChange?.(hasCardOverflow(node.firstElementChild));
    };

    draw();
    // A font arriving late changes every line's width: fit again.
    document.fonts.addEventListener("loadingdone", draw);
    return () => document.fonts.removeEventListener("loadingdone", draw);
  }, [template, verse, options, scope, width, height, onOverflowChange]);

  return (
    <div className={cn("relative overflow-hidden", className)} style={{ width: displayWidth, height: height * scale }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        <div
          ref={cardRef}
          data-card-id={template.id}
          dir="ltr"
          className={cn("relative overflow-hidden", template.fitting === "measure" && "ac-card")}
          data-arabic-font={arabicFont ? "" : undefined}
          data-translation-font={translationFont ? "" : undefined}
          // Glyph widths that don't depend on the screen's pixel density: lines break
          // the same on a retina phone, a desktop and in the exported PNG.
          style={
            {
              width,
              height,
              textRendering: "geometricPrecision",
              ...(arabicFont && { "--card-arabic-font": arabicFont }),
              ...(translationFont && { "--card-translation-font": translationFont }),
            } as React.CSSProperties
          }
        />
      </div>
    </div>
  );
});
