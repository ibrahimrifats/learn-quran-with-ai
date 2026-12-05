import { Amiri, Amiri_Quran, Crimson_Text, Inter } from "next/font/google";

// Fallback for the system font stack (globals.css): Apple devices use SF.
// "optional": used only if it arrives in the first ~100 ms (it is preloaded,
// so usually it does), never swapped in later. A late swap re-lays the hero
// headline, which showed up as a late LCP and as layout shift.
export const interFont = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "optional",
});

// Secondary Arabic font (tafseer, Arabic UI text). Not preloaded: its four
// files competed with the LCP image on pages that show no Arabic at all.
export const amiriFont = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
  preload: false,
});

// The Quran's own font: the ayat in the reader and the surah names on the
// home list. Preloaded, so the Arabic paints once in its final shape
// instead of in a fallback with other line heights (layout shift).
export const amiriQuranFont = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-amiri-quran",
  display: "swap",
});

// Brand serif (share images, tafseer card). Not preloaded: only a few
// screens use it, so other pages don't download it.
export const crimsonFont = Crimson_Text({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-crimson",
  display: "swap",
  preload: false,
});

export const fontVariables = [
  interFont.variable,
  amiriFont.variable,
  amiriQuranFont.variable,
  crimsonFont.variable,
].join(" ");
