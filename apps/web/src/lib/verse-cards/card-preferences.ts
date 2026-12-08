import { z } from "zod";

import { createLocalJsonStore } from "@/lib/storage/local-json-store";

import {
  ARABIC_CARD_FONTS,
  CARD_QUALITIES,
  CARD_RATIOS,
  DEFAULT_CARD_OPTIONS,
  TEXT_SCALE,
  TRANSLATION_CARD_FONTS,
  type CardOptions,
  type CardQuality,
} from "./card-types";

/**
 * The last design, text mode, size and quality, remembered on this device
 * (spec §8). Never sent anywhere. Bad or old data falls back to the defaults.
 */
export interface CardPreferences {
  templateId: string | null;
  options: CardOptions;
  quality: CardQuality;
}

export const DEFAULT_CARD_PREFERENCES: CardPreferences = {
  templateId: null,
  options: DEFAULT_CARD_OPTIONS,
  quality: "standard",
};

import { DEFAULT_TEXT_OFFSETS, MAX_OFFSET } from "./text-positions";

const pointSchema = z
  .object({
    x: z.number().min(-MAX_OFFSET).max(MAX_OFFSET).catch(0),
    y: z.number().min(-MAX_OFFSET).max(MAX_OFFSET).catch(0),
  })
  .catch({ x: 0, y: 0 });

const offsetsSchema = z
  .object({
    arabic: pointSchema,
    translation: pointSchema,
    reference: pointSchema,
  })
  .catch(DEFAULT_TEXT_OFFSETS);

const schema = z.object({
  templateId: z.string().max(80).nullable().catch(null),
  // Each field falls back on its own, so preferences saved before a new option existed are kept.
  options: z
    .object({
      ratio: z.enum(CARD_RATIOS).catch(DEFAULT_CARD_OPTIONS.ratio),
      showTranslation: z.boolean().catch(true),
      showSurah: z.boolean().catch(true),
      showMarker: z.boolean().catch(true),
      arabicFont: z.enum(ARABIC_CARD_FONTS).catch("design"),
      translationFont: z.enum(TRANSLATION_CARD_FONTS).catch("design"),
      textScale: z.number().min(TEXT_SCALE.min).max(TEXT_SCALE.max).catch(1),
      offsets: offsetsSchema,
    })
    .catch(DEFAULT_CARD_OPTIONS),
  quality: z.enum(CARD_QUALITIES).catch("standard"),
});

export const cardPreferencesStore = createLocalJsonStore<CardPreferences>(
  "noor.verse-cards.v1",
  DEFAULT_CARD_PREFERENCES,
  (raw) => schema.safeParse(raw).data ?? null,
);
