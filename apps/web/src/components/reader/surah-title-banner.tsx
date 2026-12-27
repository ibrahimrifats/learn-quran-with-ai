import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

import {
  FRAME_HEIGHT,
  GAP,
  HAIR,
  INNER_PANEL_INSET,
  INNER_PANEL_SCALE,
  PANEL_END,
  PANEL_LOBE,
  PANEL_TOP,
  ROSETTE,
  ROSETTE_CENTRE,
  ROSETTE_EYE_RADIUS,
  ROSETTE_RING_RADIUS,
  VINE_LEAVES,
  VINE_STEMS,
} from "./surah-ornament";

const HALF_ID = "surah-frame-half";
const PAPER = "var(--mushaf-paper)";
const INNER_LINE_TOP = FRAME_HEIGHT / 2 - (FRAME_HEIGHT / 2 - PANEL_TOP) * INNER_PANEL_SCALE;

function Border({ inset, width }: { inset: number; width: number }) {
  // An SVG rect has no "100% minus 5px" width, so CSS sets the size.
  return (
    <rect
      x={inset}
      y={inset}
      style={{ width: `calc(100% - ${inset * 2}px)`, height: FRAME_HEIGHT - inset * 2 }}
      strokeWidth={width}
    />
  );
}

/** Everything left of the centre line; the frame draws it twice, once mirrored. */
function LeftHalf() {
  const innerEnd = `translate(${INNER_PANEL_INSET} ${(FRAME_HEIGHT / 2) * (1 - INNER_PANEL_SCALE)}) scale(1 ${INNER_PANEL_SCALE})`;
  return (
    <svg id={HALF_ID} width="50%" height={FRAME_HEIGHT}>
      <path d={VINE_STEMS} strokeWidth={HAIR} strokeLinecap="round" strokeOpacity={0.75} />
      <path d={VINE_LEAVES} fill="currentColor" fillOpacity={0.55} stroke="none" />
      <path d={ROSETTE} fill={PAPER} strokeWidth={HAIR} />
      <circle cx={ROSETTE_CENTRE.x} cy={ROSETTE_CENTRE.y} r={ROSETTE_EYE_RADIUS} fill="currentColor" stroke="none" />
      <circle cx={ROSETTE_CENTRE.x} cy={ROSETTE_CENTRE.y} r={ROSETTE_RING_RADIUS} strokeWidth={HAIR} />
      {/* The name's panel starts at a quarter of the frame: 50% of this half. */}
      <svg x="50%" width="50%" height={FRAME_HEIGHT} overflow="visible">
        {/* Full height, so the vine ends at the panel; 1px under the end piece, so no seam shows. */}
        <rect x={PANEL_LOBE - 1} width="100%" height={FRAME_HEIGHT} fill={PAPER} stroke="none" />
        <path d={PANEL_END} fill={PAPER} strokeWidth={HAIR * 1.6} />
        <path d={PANEL_END} transform={innerEnd} strokeWidth={HAIR} strokeOpacity={0.6} />
        {[PANEL_TOP, FRAME_HEIGHT - PANEL_TOP].map((y) => (
          <line key={y} x1={PANEL_LOBE} x2="100%" y1={y} y2={y} strokeWidth={HAIR * 1.6} />
        ))}
        {[INNER_LINE_TOP, FRAME_HEIGHT - INNER_LINE_TOP].map((y) => (
          <line key={y} x1={PANEL_LOBE + INNER_PANEL_INSET} x2="100%" y1={y} y2={y} strokeWidth={HAIR} strokeOpacity={0.6} />
        ))}
      </svg>
    </svg>
  );
}

/**
 * The surah's name in an ornate band, like the heading of a printed mushaf,
 * drawn as in the Android and iOS apps. Only percentages depend on the width,
 * so it needs no measuring and the server HTML is already the final drawing.
 */
export function SurahTitleBanner({ titleArabic }: { titleArabic: string }) {
  return (
    <div className={cn("relative mb-2 grid place-items-center bg-mushaf-paper text-mushaf-ink", layoutClasses.reader.surahFrame)}>
      <svg
        aria-hidden="true"
        height={FRAME_HEIGHT}
        fill="none"
        stroke="currentColor"
        className={cn("absolute top-0 left-0", layoutClasses.reader.surahFrameDrawing)}
      >
        <LeftHalf />
        <svg x="100%" overflow="visible">
          <g transform="scale(-1 1)">
            <use href={`#${HALF_ID}`} />
          </g>
        </svg>
        <Border inset={HAIR} width={HAIR * 2.2} />
        <Border inset={GAP} width={HAIR} />
        <Border inset={GAP * 2} width={HAIR} />
      </svg>

      <span lang="ar" dir="rtl" className={cn("relative font-quran whitespace-nowrap", layoutClasses.reader.bannerTitle)}>
        {titleArabic}
      </span>
    </div>
  );
}
