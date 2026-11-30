import { Amiri, Amiri_Quran, Inter, Space_Grotesk } from "next/font/google";

export const interFont = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const spaceGroteskFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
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

export const fontVariables = [
  interFont.variable,
  spaceGroteskFont.variable,
  amiriFont.variable,
  amiriQuranFont.variable,
].join(" ");
