import { en, type UiText } from "./en";

export type { UiText };

/**
 * Static UI labels (buttons, headings, hints). Quran content and its 57
 * translations come from the server; these are only the interface strings.
 * Add a locale by creating a file with the same shape as `en.ts`.
 */
const uiTextByLocale: Record<string, UiText> = { en };

export function hasUiText(locale: string) {
  return locale in uiTextByLocale;
}

export function getUiText(locale = "en"): UiText {
  return uiTextByLocale[locale] ?? en;
}
