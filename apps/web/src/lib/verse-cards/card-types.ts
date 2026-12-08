/**
 * Verse cards: an ayah made into a shareable image
 * (openspec/changes/add-verse-cards, design/verse-cards/).
 */

export const CARD_RATIOS = ["1:1", "4:5", "9:16"] as const;
export type CardRatio = (typeof CARD_RATIOS)[number];

export const CARD_QUALITIES = ["standard", "high"] as const;
export type CardQuality = (typeof CARD_QUALITIES)[number];

/** Everything a template draws. The Quran text comes from the app's data, never typed. */
export interface CardVerse {
  surah: number;
  ayah: number;
  /** Exact Arabic from public/quran/arabic (INVARIANT 1). */
  arabic: string;
  /** The reader's translation; empty when none is loaded. */
  translation: string;
  /** Language of the translation, e.g. "bn": picks the font and line height. */
  translationLanguage: string;
  surahEn: string;
  /** e.g. "سورة الشرح" */
  surahAr: string;
}

/** Font choices; "design" keeps each template's own font. All are loaded by card-fonts.ts. */
export const ARABIC_CARD_FONTS = ["design", "amiri-quran", "amiri", "scheherazade"] as const;
export type ArabicCardFont = (typeof ARABIC_CARD_FONTS)[number];
export const TRANSLATION_CARD_FONTS = ["design", "crimson", "inter", "cormorant", "playfair", "courier"] as const;
export type TranslationCardFont = (typeof TRANSLATION_CARD_FONTS)[number];

/** CSS for each choice; null = the template's own. Variables come from card-fonts.ts (and the app's Amiri Quran). */
export const ARABIC_FONT_CSS: Record<ArabicCardFont, string | null> = {
  design: null,
  "amiri-quran": "var(--font-amiri-quran), serif",
  amiri: "var(--card-font-amiri), serif",
  scheherazade: "var(--card-font-scheherazade), serif",
};
export const TRANSLATION_FONT_CSS: Record<TranslationCardFont, string | null> = {
  design: null,
  crimson: "var(--card-font-crimson), Georgia, serif",
  inter: "var(--card-font-inter), system-ui, sans-serif",
  cormorant: "var(--card-font-cormorant), serif",
  playfair: "var(--card-font-playfair), serif",
  courier: "var(--card-font-courier), monospace",
};

import { DEFAULT_TEXT_OFFSETS, type TextOffsets } from "./text-positions";

/** Text size slider: a multiplier on every template's fitted sizes. */
export const TEXT_SCALE = { min: 0.7, max: 1.3, step: 0.05 } as const;

export interface CardOptions {
  ratio: CardRatio;
  showTranslation: boolean;
  showSurah: boolean;
  showMarker: boolean;
  arabicFont: ArabicCardFont;
  translationFont: TranslationCardFont;
  textScale: number;
  offsets: TextOffsets;
}

export const DEFAULT_CARD_OPTIONS: CardOptions = {
  ratio: "4:5",
  showTranslation: true,
  showSurah: true,
  showMarker: true,
  arabicFont: "design",
  translationFont: "design",
  textScale: 1,
  offsets: DEFAULT_TEXT_OFFSETS,
};

/**
 * Social sizes in the panel, by where the image is posted. Every one maps to
 * a ratio all 70 designs are built for.
 */
export const SOCIAL_SIZES = [
  { id: "instagram-post", ratio: "4:5" },
  { id: "square-post", ratio: "1:1" },
  { id: "story", ratio: "9:16" },
] as const satisfies readonly { id: string; ratio: CardRatio }[];

/** Design height of a 1080 px wide card (spec §1). */
export const NOOR_HEIGHTS: Record<CardRatio, number> = { "1:1": 1080, "4:5": 1350, "9:16": 1920 };
export const NOOR_WIDTH = 1080;

export const SITE_LABEL = "learnquranwithai.org";
