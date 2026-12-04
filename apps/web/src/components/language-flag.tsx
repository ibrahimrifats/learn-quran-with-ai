"use client";

import { Globe } from "lucide-react";
import { useSyncExternalStore } from "react";

import type { Language } from "@/types/language";

let flagSupport: boolean | null = null;

/**
 * Flag emoji are two letters (🇺🇸 is "U" + "S") that the system font joins
 * into a flag. Windows has no flag glyphs and shows the bare letters. Test
 * once: draw a flag on a tiny canvas; a real flag has colour, letters are
 * plain black (grey) pixels.
 */
function supportsFlagEmoji() {
  if (flagSupport !== null) return flagSupport;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 20;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return (flagSupport = true);
    context.font = "16px sans-serif";
    context.textBaseline = "top";
    context.fillStyle = "#000";
    context.fillText("\u{1F1FA}\u{1F1F8}", 0, 0);
    const pixels = context.getImageData(0, 0, 20, 20).data;
    flagSupport = false;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index] !== pixels[index + 1] || pixels[index + 1] !== pixels[index + 2]) {
        flagSupport = true;
        break;
      }
    }
  } catch {
    flagSupport = true;
  }
  return flagSupport;
}

const noSubscription = () => () => {};

/**
 * The language's flag, or a fallback where the system can't draw flags:
 * the globe icon (`fallback="icon"`) or the language code (`"code"`).
 * The server assumes flags work, so its HTML is the same for everyone.
 */
export function LanguageFlag({ language, fallback }: { language: Language; fallback: "icon" | "code" }) {
  const hasFlags = useSyncExternalStore(noSubscription, supportsFlagEmoji, () => true);

  if (hasFlags) return <>{language.flag}</>;
  if (fallback === "icon") return <Globe aria-hidden="true" className="size-[18px]" strokeWidth={2} />;
  return <span className="text-[11px] font-bold tracking-wide">{language.code.split("-")[0].toUpperCase()}</span>;
}
