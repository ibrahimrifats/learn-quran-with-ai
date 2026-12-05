"use client";

import { useLayoutEffect } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { getReaderSettingsSnapshot, applyReaderSettings } from "@/lib/reader/reader-settings-dom";
import { applyTheme, storedTheme } from "@/lib/theme";

/**
 * The root layout is under [locale], so switching language renders a new
 * <html> on the client. The inline <head> script only runs on a full page
 * load, so the new <html> came without data-theme (dark → day) or the
 * reader's data-reader-* settings. Put them back before the browser paints.
 */
export function HtmlPreferencesSync() {
  const locale = useCurrentLocale();

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.theme !== storedTheme()) applyTheme(storedTheme());
    applyReaderSettings(root, getReaderSettingsSnapshot());
  }, [locale]);

  return null;
}
