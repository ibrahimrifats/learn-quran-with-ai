import { toBlob } from "html-to-image";

import { NOOR_WIDTH, type CardQuality } from "@/lib/verse-cards/card-types";
import { freezeLineBreaks } from "@/lib/verse-cards/freeze-line-breaks";

import { cardFontFamilies } from "./card-fonts";

/**
 * Turns the card on screen into a PNG, in the browser (nothing is uploaded).
 *
 * Exact by construction: the node exported is the one the reader is looking
 * at, at its design size (the preview only scales its parent with CSS), drawn
 * by the same browser engine (an SVG foreignObject) with the same fonts.
 *
 * Fonts are the trap: the image can't see the page's fonts, so they are
 * embedded. We embed exactly the faces the card's elements use, read from
 * their computed font-family. html-to-image's own embedding missed fonts
 * whose family name two @font-face sets share (the app's Crimson Text and
 * the cards' italic one), and the translation fell back to Georgia.
 */

const unquote = (family: string) => family.trim().replace(/^["']|["']$/g, "");

/** Every family any element of the card asks for, e.g. "Amiri Quran", "Crimson Text". */
function usedFamilies(node: HTMLElement) {
  const families = new Set<string>();
  for (const element of [node, ...node.querySelectorAll<HTMLElement>("*")]) {
    for (const family of getComputedStyle(element).fontFamily.split(",")) families.add(unquote(family));
  }
  return families;
}

function fontFaceRules(): { rule: CSSFontFaceRule; base: string }[] {
  const found: { rule: CSSFontFaceRule; base: string }[] = [];
  const walk = (rules: CSSRuleList, base: string) => {
    for (const rule of rules) {
      if (rule instanceof CSSFontFaceRule) found.push({ rule, base });
      else if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules, base);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules, sheet.href ?? document.baseURI);
    } catch {
      // A cross-origin stylesheet can't be read; ours are all same-origin.
    }
  }
  return found;
}

const dataUrls = new Map<string, Promise<string>>();

function toDataUrl(url: string) {
  let request = dataUrls.get(url);
  if (!request) {
    request = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Font ${url}: HTTP ${response.status}`);
        return response.blob();
      })
      .then((blob) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      }));
    request.catch(() => dataUrls.delete(url));
    dataUrls.set(url, request);
  }
  return request;
}

/** @font-face rules for the families the card uses, with their files inlined as data URLs. */
async function fontEmbedCss(node: HTMLElement) {
  const families = usedFamilies(node);
  const rules = fontFaceRules().filter(({ rule }) => families.has(unquote(rule.style.getPropertyValue("font-family"))));

  const css = await Promise.all(
    rules.map(async ({ rule, base }) => {
      let text = rule.cssText;
      for (const match of text.matchAll(/url\((["']?)([^"')]+)\1\)/g)) {
        if (match[2].startsWith("data:")) continue;
        try {
          text = text.replace(match[0], `url("${await toDataUrl(new URL(match[2], base).toString())}")`);
        } catch {
          // Skip an unreachable subset or offline font face rather than aborting the export.
        }
      }
      return text;
    }),
  );
  return css.join("\n");
}

async function waitForFonts(node: HTMLElement) {
  await document.fonts.ready;
  const families = [...cardFontFamilies, getComputedStyle(document.documentElement).getPropertyValue("--font-amiri-quran")];
  await Promise.all(families.filter(Boolean).map((family) => document.fonts.load(`40px ${family}`, node.textContent ?? "").catch(() => [])));
  // An italic or bold face loads only once text asks for it: load those the card uses.
  await Promise.all(
    [node, ...node.querySelectorAll<HTMLElement>("*")].map((element) => {
      const style = getComputedStyle(element);
      return document.fonts.load(`${style.fontStyle} ${style.fontWeight} 40px ${style.fontFamily}`, element.textContent ?? "").catch(() => []);
    }),
  );
}

const isSafari = () => /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

export interface ExportedCard {
  blob: Blob;
  width: number;
  height: number;
}

export async function exportCard(node: HTMLElement, quality: CardQuality): Promise<ExportedCard> {
  await waitForFonts(node);
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  const pixelRatio = (NOOR_WIDTH / width) * (quality === "high" ? 2 : 1);
  const options = { width, height, pixelRatio, fontEmbedCSS: await fontEmbedCss(node), cacheBust: false };

  // The lines the reader sees, pinned for the capture (freeze-line-breaks.ts), then released.
  const unfreeze = freezeLineBreaks(node);
  let blob: Blob | null;
  try {
    // Safari's first capture can miss images that were just inlined: draw twice, keep the second.
    if (isSafari()) await toBlob(node, options);
    blob = await toBlob(node, options);
  } finally {
    unfreeze();
  }
  if (!blob) throw new Error("The card could not be drawn");
  return { blob, width: Math.round(width * pixelRatio), height: Math.round(height * pixelRatio) };
}

/** noor-94-5-noor-01-mushaf-gold.png (spec §7). */
export const cardFileName = (surah: number, ayah: number, templateId: string) => `noor-${surah}-${ayah}-${templateId}.png`;

/** Web Share with the file where the browser supports it; otherwise a download. */
export async function shareOrDownload(blob: Blob, fileName: string, shareText: string, preferShare: boolean) {
  const file = new File([blob], fileName, { type: "image/png" });
  if (preferShare && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: shareText });
      return "shared" as const;
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return "cancelled" as const;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded" as const;
}
