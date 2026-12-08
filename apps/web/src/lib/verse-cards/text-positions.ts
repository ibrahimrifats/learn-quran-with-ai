/**
 * Movable text offsets for verse cards and animated video scenes.
 *
 * Offsets are stored as fractions of the card's design width and height
 * (e.g. x = 0.05 means +5% of card width), so a reader's arrangement survives
 * switching aspect ratios (1:1, 4:5, 9:16) and maps identically to still PNG
 * and video exports.
 */

import type { CardVerse } from "./card-types";

export const MOVABLE_PARTS = ["arabic", "translation", "reference"] as const;
export type MovablePart = (typeof MOVABLE_PARTS)[number];

export interface PointOffset {
  /** Fraction of card width, clamped to [-MAX_OFFSET, MAX_OFFSET]. */
  x: number;
  /** Fraction of card height, clamped to [-MAX_OFFSET, MAX_OFFSET]. */
  y: number;
}

export type TextOffsets = Record<MovablePart, PointOffset>;

export const MAX_OFFSET = 0.4;
export const CENTER_SNAP_THRESHOLD = 0.015;

export const ZERO_OFFSET: PointOffset = { x: 0, y: 0 };

export const DEFAULT_TEXT_OFFSETS: TextOffsets = {
  arabic: { x: 0, y: 0 },
  translation: { x: 0, y: 0 },
  reference: { x: 0, y: 0 },
};

const round4 = (n: number) => Math.round(n * 10_000) / 10_000;

export function clampOffset(x: number, y: number): PointOffset {
  const cx = Number.isFinite(x) ? Math.min(MAX_OFFSET, Math.max(-MAX_OFFSET, x)) : 0;
  const cy = Number.isFinite(y) ? Math.min(MAX_OFFSET, Math.max(-MAX_OFFSET, y)) : 0;
  return { x: round4(cx), y: round4(cy) };
}

export function snapToCenter(
  offset: PointOffset,
  threshold = CENTER_SNAP_THRESHOLD,
): { offset: PointOffset; snappedX: boolean; snappedY: boolean } {
  const clamped = clampOffset(offset.x, offset.y);
  const snappedX = Math.abs(clamped.x) <= threshold;
  const snappedY = Math.abs(clamped.y) <= threshold;
  return {
    offset: { x: snappedX ? 0 : clamped.x, y: snappedY ? 0 : clamped.y },
    snappedX,
    snappedY,
  };
}

export function offsetToPixels(offset: PointOffset, width: number, height: number): { dx: number; dy: number } {
  return {
    dx: Math.round(offset.x * width),
    dy: Math.round(offset.y * height),
  };
}

export function hasCustomOffsets(offsets: TextOffsets): boolean {
  return MOVABLE_PARTS.some((part) => offsets[part].x !== 0 || offsets[part].y !== 0);
}

export function nudgeOffset(offset: PointOffset, key: string, shiftKey = false): PointOffset | null {
  const step = shiftKey ? 0.04 : 0.01;
  switch (key) {
    case "ArrowLeft":
      return clampOffset(offset.x - step, offset.y);
    case "ArrowRight":
      return clampOffset(offset.x + step, offset.y);
    case "ArrowUp":
      return clampOffset(offset.x, offset.y - step);
    case "ArrowDown":
      return clampOffset(offset.x, offset.y + step);
    default:
      return null;
  }
}

function findInnermostByText(root: HTMLElement, needle: string, exclude: Set<HTMLElement>): HTMLElement | null {
  if (!needle) return null;
  let best: HTMLElement | null = null;
  const elements = root.querySelectorAll<HTMLElement>("p, div, span, header, footer, h1, h2, h3, h4");
  for (const el of elements) {
    if (exclude.has(el)) continue;
    if (el.getAttribute("aria-hidden") === "true") continue;
    const text = el.textContent ?? "";
    if (!text.includes(needle)) continue;
    // Prefer the most specific (deepest) block element containing the needle.
    if (!best || best.contains(el)) {
      const display = typeof getComputedStyle === "function" ? getComputedStyle(el).display : "block";
      if (display !== "inline" || el.tagName === "P") {
        best = el;
      }
    }
  }
  return best;
}

/**
 * Finds the Arabic verse block, translation block, and reference block inside
 * any rendered card template (both Noor and AyahCanvas designs).
 */
export function locateMovableElements(
  root: HTMLElement,
  verse: Pick<CardVerse, "arabic" | "translation" | "surah" | "ayah">,
): Record<MovablePart, HTMLElement | null> {
  const exclude = new Set<HTMLElement>();
  const arabicNeedle = verse.arabic.trim().slice(0, 14);
  const arabic =
    root.querySelector<HTMLElement>('p[lang="ar"][dir="rtl"]') ??
    findInnermostByText(root, arabicNeedle, exclude);
  if (arabic) exclude.add(arabic);

  const translationNeedle = verse.translation.trim().slice(0, 18);
  const translation = translationNeedle ? findInnermostByText(root, translationNeedle, exclude) : null;
  if (translation) exclude.add(translation);

  const refNeedle = `${verse.surah}:${verse.ayah}`;
  const reference = findInnermostByText(root, refNeedle, exclude);

  return { arabic, translation, reference };
}

/**
 * Applies fractional text offsets directly onto the rendered card's DOM nodes
 * using CSS `translate` (which composes cleanly with any template `transform`
 * and is captured identically by html-to-image).
 *
 * Clamps each element's translation so it stays inside its own parent panel
 * (e.g. glass card or ticket frame) and never escapes its container bounds.
 */
export function applyOffsetsToDom(
  root: HTMLElement,
  verse: Pick<CardVerse, "arabic" | "translation" | "surah" | "ayah">,
  offsets: TextOffsets,
  width: number,
  height: number,
): Record<MovablePart, HTMLElement | null> {
  const elements = locateMovableElements(root, verse);
  const rootRect = root.getBoundingClientRect();
  const scale = rootRect.width > 0 && width > 0 ? rootRect.width / width : 1;

  for (const part of MOVABLE_PARTS) {
    const el = elements[part];
    if (!el) continue;
    el.dataset.movablePart = part;
    const { dx, dy } = offsetToPixels(offsets[part], width, height);
    if (dx === 0 && dy === 0) {
      el.style.translate = "";
      continue;
    }

    // Measure natural position first so we can clamp inside the element's container.
    el.style.translate = "";
    const container = el.parentElement ?? root;
    const elRect = el.getBoundingClientRect();
    const boxRect = container.getBoundingClientRect();
    let clampedDx = dx;
    let clampedDy = dy;
    if (elRect.width > 0 && elRect.height > 0 && boxRect.width > 0 && boxRect.height > 0) {
      const pad = 8;
      const minDx = Math.min(0, (boxRect.left - elRect.left) / scale + pad);
      const maxDx = Math.max(0, (boxRect.right - elRect.right) / scale - pad);
      const minDy = Math.min(0, (boxRect.top - elRect.top) / scale + pad);
      const maxDy = Math.max(0, (boxRect.bottom - elRect.bottom) / scale - pad);
      clampedDx = Math.round(Math.min(maxDx, Math.max(minDx, dx)));
      clampedDy = Math.round(Math.min(maxDy, Math.max(minDy, dy)));
    }
    el.style.translate = clampedDx === 0 && clampedDy === 0 ? "" : `${clampedDx}px ${clampedDy}px`;
  }
  return elements;
}
