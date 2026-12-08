import { CARD_TEMPLATES, type CardGroup } from "../card-registry";

export interface LookTheme {
  bg: string;
  bgGradient?: [string, string];
  bgImage?: string;
  overlayGradient?: [string, string];
  meshStops?: { x: number; y: number; r: number; color: string }[];
  arabicColor: string;
  translationColor: string;
  accentColor: string;
  mutedColor: string;
  pillBg: string;
  pillBorder: string;
  logoPath: string;
  progressTrack: string;
}

export interface AnimatedLookItem {
  id: string;
  name: string;
  group: CardGroup;
  swatchCss: string;
  theme: LookTheme;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [15, 20, 30];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function isDarkHex(hex: string): boolean {
  const [r, g, b] = parseHex(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.52;
}

const NOOR_BG_IMAGES: Record<string, { img: string; dark: boolean }> = {
  "noor-01-": { img: "/cards/paper-cream.webp", dark: false },
  "noor-02-": { img: "/cards/paper-cool.webp", dark: false },
  "noor-03-": { img: "/cards/paper-cream.webp", dark: false },
  "noor-04-": { img: "/cards/paper-navy.webp", dark: true },
  "noor-05-": { img: "/cards/night-portrait.webp", dark: true },
};

function buildThemeForTemplate(id: string, swatch: string[]): { theme: LookTheme; swatchCss: string } {
  const primary = swatch[0] ?? "#0B0F17";
  const secondary = swatch[1] ?? primary;
  const accentRaw = swatch[2] ?? swatch[1] ?? "#D6B26E";

  const bgMatch = Object.entries(NOOR_BG_IMAGES).find(([prefix]) => id.startsWith(prefix))?.[1];
  const dark = bgMatch ? bgMatch.dark : isDarkHex(primary);

  // Ensure accent has readable contrast against the background.
  const accentColor =
    isDarkHex(accentRaw) === dark ? (dark ? "#E9A066" : "#0A5767") : accentRaw;

  const isMintMesh = id.startsWith("noor-07-");
  const isDawnGlass = id.startsWith("noor-08-");

  const theme: LookTheme = {
    bg: primary,
    bgGradient: !bgMatch && secondary !== primary ? [primary, secondary] : undefined,
    bgImage: bgMatch?.img,
    overlayGradient: bgMatch
      ? dark
        ? ["rgba(8,11,18,0.58)", "rgba(8,11,18,0.82)"]
        : ["rgba(246,239,226,0.18)", "rgba(246,239,226,0.34)"]
      : undefined,
    meshStops: isMintMesh
      ? [
          { x: 0, y: 0, r: 0.72, color: "rgba(166,235,205,0.72)" },
          { x: 1, y: 0.1, r: 0.65, color: "rgba(180,218,250,0.65)" },
          { x: 1, y: 1, r: 0.72, color: "rgba(251,210,172,0.62)" },
          { x: 0, y: 1, r: 0.68, color: "rgba(220,208,248,0.62)" },
        ]
      : isDawnGlass
        ? [
            { x: 0, y: 0, r: 0.75, color: "rgba(255,217,192,0.85)" },
            { x: 0.5, y: 0.45, r: 0.7, color: "rgba(248,199,218,0.80)" },
            { x: 1, y: 1, r: 0.75, color: "rgba(185,219,247,0.82)" },
          ]
        : undefined,
    arabicColor: dark ? "#F7EFE0" : "#1D1B18",
    translationColor: dark ? "rgba(247,239,224,0.84)" : "rgba(29,27,24,0.80)",
    accentColor,
    mutedColor: dark ? "rgba(247,239,224,0.72)" : "rgba(29,27,24,0.68)",
    pillBg: dark ? "rgba(255,255,255,0.10)" : "rgba(29,27,24,0.08)",
    pillBorder: dark ? "rgba(255,255,255,0.22)" : "rgba(29,27,24,0.18)",
    logoPath: dark ? "/cards/noor-logo-white.png" : "/cards/noor-logo-color.png",
    progressTrack: dark ? "rgba(255,255,255,0.22)" : "rgba(29,27,24,0.16)",
  };

  const swatchCss = isMintMesh
    ? "linear-gradient(145deg, #B5F0D6 0%, #CAE2FA 52%, #FCE0C5 100%)"
    : isDawnGlass
      ? "linear-gradient(155deg, #FFD9C0 0%, #F8C7DA 48%, #B9DBF7 100%)"
      : secondary !== primary
        ? `linear-gradient(150deg, ${primary} 0%, ${secondary} 100%)`
        : primary;

  return { theme, swatchCss };
}

/** All 70 card designs available as animated video looks. */
export const ANIMATED_LOOK_ITEMS: AnimatedLookItem[] = CARD_TEMPLATES.map((template) => {
  const { theme, swatchCss } = buildThemeForTemplate(template.id, template.swatch);
  return {
    id: template.id,
    name: template.name,
    group: template.group,
    swatchCss,
    theme,
  };
});

export const DEFAULT_ANIMATED_LOOK_ID =
  ANIMATED_LOOK_ITEMS.find((item) => item.id.startsWith("noor-05-"))?.id ?? ANIMATED_LOOK_ITEMS[0].id;

const byId = new Map(ANIMATED_LOOK_ITEMS.map((item) => [item.id, item.theme]));

export function resolveLookTheme(lookId: string): LookTheme {
  return byId.get(lookId) ?? ANIMATED_LOOK_ITEMS[0].theme;
}
