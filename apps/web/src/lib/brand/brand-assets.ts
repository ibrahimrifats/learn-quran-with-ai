import { scheduleIdleTask } from "@/lib/offline/idle-task";

/** The painted night sky behind the install dialog and the tafseer card (928×520 WebP, 18 KB). */
export const NIGHT_SCENE_SRC = "/brand/night-scene-card.webp";

/** The app icon at 2× its 96 px dialog size (WebP, 5 KB; the PNG was 63 KB). */
export const DIALOG_LOGO_SRC = "/brand/logo-192.webp";

/**
 * Brand pieces a popup needs on its first frame. Loading them when the popup
 * opens showed the dialog empty, then the picture, then the title swapping
 * font (seen in session recordings). Warmed ahead of time, the browser has
 * them decoded and the popup paints whole.
 */
export const BRAND_ASSETS = {
  installDialog: { images: [DIALOG_LOGO_SRC, NIGHT_SCENE_SRC], serifWeights: [700] },
  tafseerCard: { images: [NIGHT_SCENE_SRC], serifWeights: [400] },
} as const;

export type BrandAssetSet = keyof typeof BRAND_ASSETS;

const warmed = new Set<string>();

/** Downloads and decodes each asset once per page; repeat calls are free. */
export function warmBrandAssets(set: BrandAssetSet): void {
  const { images, serifWeights } = BRAND_ASSETS[set];

  for (const src of images) {
    if (warmed.has(src)) continue;
    warmed.add(src);
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    // Decoding now, off the popup's first frame; a failure only means it loads later.
    image.decode?.().catch(() => undefined);
  }

  // next/font names the family with a hash, published as --font-crimson.
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-crimson").trim();
  if (!family || !document.fonts?.load) return;
  for (const weight of serifWeights) {
    const key = `font:${weight}`;
    if (warmed.has(key)) continue;
    warmed.add(key);
    document.fonts.load(`${weight} 1em ${family}`).catch(() => undefined);
  }
}

/** True when the visitor asked to save data or is on a very slow network. */
function prefersSavingData(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  return Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType ?? "");
}

/**
 * Warms a set once the page is idle, so it never competes with the page's
 * own loading. Skipped under Data Saver: those visitors get the assets on
 * intent (hover, tap) instead. Returns a cancel function for effects.
 */
export function warmBrandAssetsWhenIdle(set: BrandAssetSet, timeoutMs = 5000): () => void {
  if (prefersSavingData()) return () => undefined;
  return scheduleIdleTask(() => warmBrandAssets(set), timeoutMs);
}
