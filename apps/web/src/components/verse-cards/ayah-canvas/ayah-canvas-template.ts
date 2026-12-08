import { countArabicLetters } from "@/lib/verse-cards/fit";
import { SITE_LABEL, type CardOptions, type CardVerse } from "@/lib/verse-cards/card-types";

/** What an AyahCanvas template draws (the design file's `d`). */
export interface AyahCanvasData {
  surahAr: string;
  arabic: string;
  translation: string;
  /** e.g. "Ash-Sharh 94:5" */
  refLine: string;
  watermark: string;
  /** Multiplies every text size; lowered until the text fits (see card-frame.tsx). */
  scale: number;
}

export interface AyahCanvasTemplate {
  id: string;
  num: string;
  name: string;
  category: string;
  tag: string;
  palette: string[];
  render: (d: AyahCanvasData) => string;
}

/**
 * The AyahCanvas designs are drawn at this width. Exported at 2.5× (1080 px)
 * or 5× (2160 px), the same pixel widths as the Noor cards.
 */
export const AYAH_CANVAS_WIDTH = 432;

/** Text larger than this would overflow on most templates; fitting can only shrink it from here. */
export const AYAH_CANVAS_MAX_SCALE = 1.25;
export const AYAH_CANVAS_MIN_SCALE = 0.32;

/**
 * A first guess at the text scale from the length of the ayah (the design
 * was made for ~30 letters at 1×). The card frame then measures the real
 * layout and lowers it until nothing overflows.
 */
export function initialAyahCanvasScale(verse: CardVerse, options: CardOptions) {
  const letters = countArabicLetters(verse.arabic) + (options.showTranslation ? verse.translation.length / 3 : 0);
  const room = options.ratio === "9:16" ? 1.15 : options.ratio === "1:1" ? 0.9 : 1;
  const scale = Math.sqrt(40 / Math.max(letters, 1)) * room * options.textScale;
  return Math.min(AYAH_CANVAS_MAX_SCALE * options.textScale, Math.max(AYAH_CANVAS_MIN_SCALE, scale));
}

export function ayahCanvasData(verse: CardVerse, options: CardOptions, scale: number): AyahCanvasData {
  return {
    surahAr: verse.surahAr,
    arabic: verse.arabic,
    translation: options.showTranslation ? verse.translation : "",
    refLine: `${verse.surahEn} ${verse.surah}:${verse.ayah}`,
    watermark: SITE_LABEL,
    scale: Math.round(scale * 1000) / 1000,
  };
}
