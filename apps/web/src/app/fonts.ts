import { Amiri, Amiri_Quran, Crimson_Text, Inter } from "next/font/google";

// Fallback for the system font stack (globals.css): Apple devices use SF.
// "optional": used only if it arrives in the first ~100 ms (it is preloaded,
// so usually it does), never swapped in later. A late swap re-lays the hero
// headline, which showed up as a late LCP and as layout shift.
// `subsets` only picks what is preloaded: latin-ext (85 KB) stays in the CSS
// by unicode-range, but preloading it competed with the hero poster.
export const interFont = Inter({
  subsets: ["latin"],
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
// home list. "optional" + preload: the Arabic paints once in its final shape.
// With "swap" a long surah painted in a fallback and re-wrapped every ayah
// when this arrived (CLS 0.61 on Abasa). On a very slow first visit the
// system Arabic font is used until the next page, where it is cached.
export const amiriQuranFont = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-amiri-quran",
  display: "optional",
});

// Brand serif (share images, tafseer card, "Noor" in the install dialog).
// Not preloaded: only a few screens use it, so other pages don't download
// it; those screens warm it at idle (lib/brand/brand-assets.ts).
export const crimsonFont = Crimson_Text({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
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
