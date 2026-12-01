"use client";

import type { CSSProperties } from "react";

import { layoutClasses } from "@/config/layout-classes";

import { useReaderSettings } from "./reader-settings-context";

/**
 * Turns the reader settings into classes and CSS variables, so components
 * only ask "which classes?" and never repeat the rules.
 *
 * A size the reader chose replaces the responsive default (one class or the
 * other, never both), so there is no CSS specificity fight to win.
 */
export function useReaderTypography() {
  const { settings } = useReaderSettings();
  const hasArabicSize = settings.arabicFontSize !== null;
  const hasTranslationSize = settings.translationFontSize !== null;

  const style = {
    ...(hasArabicSize && {
      "--reader-arabic-size": `${settings.arabicFontSize}px`,
    }),
    ...(hasTranslationSize && {
      "--reader-translation-size": `${settings.translationFontSize}px`,
    }),
  } as CSSProperties;

  return {
    style,
    arabicFamily: settings.arabicFont === "amiri" ? "font-arabic" : "font-quran",
    ayahArabicSize: hasArabicSize ? "text-(length:--reader-arabic-size)" : layoutClasses.reader.ayahArabic,
    flowArabicSize: hasArabicSize ? "text-(length:--reader-arabic-size)" : layoutClasses.reader.flowArabic,
    translationSize: hasTranslationSize ? "text-(length:--reader-translation-size)" : layoutClasses.reader.translation,
    showArabic: settings.showArabic,
    showTranslation: settings.showTranslation,
  };
}
