import { NOOR_HEIGHTS, NOOR_WIDTH, type CardOptions, type CardRatio, type CardVerse } from "@/lib/verse-cards/card-types";

import { AYAH_CANVAS_TEMPLATES_1 } from "./ayah-canvas/ayah-canvas-templates-1.generated";
import { AYAH_CANVAS_TEMPLATES_2 } from "./ayah-canvas/ayah-canvas-templates-2.generated";
import { AYAH_CANVAS_TEMPLATES_3 } from "./ayah-canvas/ayah-canvas-templates-3.generated";
import { AYAH_CANVAS_WIDTH, ayahCanvasData, initialAyahCanvasScale } from "./ayah-canvas/ayah-canvas-template";
import { renderNoorCard } from "./noor/noor-template";
import { NOOR_TEMPLATE_SOURCES } from "./noor/noor-templates.generated";

export const CARD_GROUPS = ["noor", "classic", "nature", "islamic", "minimal"] as const;
export type CardGroup = (typeof CARD_GROUPS)[number];

/**
 * One card design, whichever file it came from. The page, gallery and
 * export only use this shape, so a new set of designs is one more mapping
 * here (Open/Closed principle).
 */
export interface CardTemplate {
  id: string;
  name: string;
  group: CardGroup;
  /** Colours for the picker's swatch. */
  swatch: string[];
  /** Design size in CSS px; the export scales it to 1080 (or 2160) px wide. */
  width: number;
  height: (ratio: CardRatio) => number;
  /** "measure": the frame lowers `scale` until the text fits; "formula": the template sizes itself (spec §3). */
  fitting: "measure" | "formula";
  initialScale: (verse: CardVerse, options: CardOptions) => number;
  render: (verse: CardVerse, options: CardOptions, scale: number) => string;
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Swatches read from each Noor card's own colours: background first, then the ink. */
const noorSwatch = (html: string) => [...new Set(html.match(/#[0-9A-Fa-f]{6}\b/g) ?? [])].slice(0, 3);

const noorTemplates: CardTemplate[] = NOOR_TEMPLATE_SOURCES.map((source) => ({
  id: `noor-${String(source.number).padStart(2, "0")}-${slug(source.name)}`,
  name: source.name,
  group: "noor",
  swatch: noorSwatch(source.html),
  width: NOOR_WIDTH,
  height: (ratio) => NOOR_HEIGHTS[ratio],
  fitting: "formula",
  initialScale: () => 1,
  render: (verse, options) => renderNoorCard(source, verse, options),
}));

const AYAH_CANVAS_HEIGHTS: Record<CardRatio, number> = { "1:1": 432, "4:5": 540, "9:16": 768 };
const isGroup = (value: string): value is CardGroup => (CARD_GROUPS as readonly string[]).includes(value);

const ayahCanvasTemplates: CardTemplate[] = [...AYAH_CANVAS_TEMPLATES_1, ...AYAH_CANVAS_TEMPLATES_2, ...AYAH_CANVAS_TEMPLATES_3].map((template) => ({
  id: `canvas-${template.num}-${template.id}`,
  name: template.name,
  group: isGroup(template.category) ? template.category : "minimal",
  swatch: template.palette,
  width: AYAH_CANVAS_WIDTH,
  height: (ratio) => AYAH_CANVAS_HEIGHTS[ratio],
  fitting: "measure",
  initialScale: initialAyahCanvasScale,
  render: (verse, options, scale) => template.render(ayahCanvasData(verse, options, scale)),
}));

/** All 70 designs: the 20 Noor cards first (the app's own look), then the 50 AyahCanvas ones. */
export const CARD_TEMPLATES: CardTemplate[] = [...noorTemplates, ...ayahCanvasTemplates];

export const findCardTemplate = (id: string | null) => CARD_TEMPLATES.find((template) => template.id === id) ?? null;
