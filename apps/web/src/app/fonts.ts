import { Amiri, Amiri_Quran, Crimson_Text, Inter } from "next/font/google";

// Fallback for the system font stack (globals.css): Apple devices use SF.
export const interFont = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const amiriFont = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const amiriQuranFont = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-amiri-quran",
  display: "swap",
  preload: false,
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
