import "server-only";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";
import en from "@/i18n/messages/en.json";

import type { Messages } from "./build-ui-text";

type Json = Messages | Messages[keyof Messages] | string | unknown[];

/**
 * Fills every key a translation is missing with the English text, so a
 * half-finished language still renders a complete page. Arrays (like the
 * microphone steps) are replaced whole, never mixed across languages.
 */
function withEnglishFallback(base: Json, override: unknown): Json {
  const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

  if (!isPlainObject(base) || !isPlainObject(override)) {
    return typeof override === typeof base && override !== null ? (override as Json) : base;
  }

  const merged: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    if (key in override) merged[key] = withEnglishFallback(base[key as keyof typeof base], override[key]);
  }
  return merged as Json;
}

/**
 * Loads `src/i18n/messages/{locale}.json` on the server. Only that one file
 * is read, and only its content is sent to the browser.
 *
 * The locale is checked against the supported list first, so a URL value
 * can never pick an arbitrary file.
 */
export async function loadMessages(locale: string): Promise<{ messages: Messages; isTranslated: boolean }> {
  if (locale === "en" || !SUPPORTED_LOCALE_CODES.includes(locale)) {
    return { messages: en, isTranslated: locale === "en" };
  }

  try {
    const translated = (await import(`@/i18n/messages/${locale}.json`)).default as unknown;
    return { messages: withEnglishFallback(en, translated) as Messages, isTranslated: true };
  } catch {
    // No file for this language yet: the whole interface stays English.
    return { messages: en, isTranslated: false };
  }
}
