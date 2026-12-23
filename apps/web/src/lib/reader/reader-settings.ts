import { z } from "zod";

import { ARABIC_SCRIPTS } from "./arabic-script";

/**
 * The reader's display settings, saved in a cookie.
 *
 * A cookie (not localStorage) because the server reads it while rendering:
 * the first HTML already has the reader's font size and translation, so the
 * page never jumps after loading (no layout shift, good CLS), and it works
 * the same for signed-out visitors.
 *
 * Pure module (no React, no Next.js), so the server, the browser and tests
 * all share one definition.
 */

export const READER_SETTINGS_COOKIE = "noor_reader";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const ARABIC_FONTS = ["amiri-quran", "amiri"] as const;
export type ArabicFont = (typeof ARABIC_FONTS)[number];

export const FONT_SIZE_LIMITS = {
  arabic: { min: 20, max: 56 },
  translation: { min: 13, max: 26 },
} as const;

export type ScreenSize = "phone" | "tablet" | "desktop";

/**
 * The size each screen gets while the reader has not picked one (null in
 * the cookie). The CSS classes in layoutClasses.reader set the same values;
 * this copy is only what the settings slider shows.
 */
export const DEFAULT_FONT_SIZES: Record<ScreenSize, { arabic: number; translation: number }> = {
  phone: { arabic: 24, translation: 14 },
  tablet: { arabic: 28, translation: 15 },
  desktop: { arabic: 32, translation: 16 },
};

const settingsSchema = z.object({
  /** Side panels; hiding both gives a clean, distraction-free page. */
  showSurahList: z.boolean(),
  showSessionPanel: z.boolean(),
  showArabic: z.boolean(),
  showTranslation: z.boolean(),
  /** Latin transliteration under each ayah. Off by default: most readers read the Arabic. */
  showTransliteration: z.boolean(),
  /** Each word's meaning under it (list view). Off by default. */
  showWordByWord: z.boolean(),
  /** Language of the word meanings (legacy global field, kept for safe cookie migration). */
  wordByWordLanguage: z.string().regex(/^[a-z]{2,3}$/).nullable(),
  /** Word-by-word meaning language remembered per interface language. */
  wordByWordByLanguage: z.record(z.string().regex(/^[a-z]{2,3}$/), z.string().regex(/^[a-z]{2,3}$/)),
  /** Translation id (legacy global field, kept for safe cookie migration). */
  translationId: z.string().regex(/^[a-z_]+$/).max(64).nullable(),
  /** Chosen translation id remembered per interface language, so switching languages uses that language's own default. */
  translationByLanguage: z.record(z.string().regex(/^[a-z]{2,3}$/), z.string().regex(/^[a-z_]+$/).max(64)),
  /** Tafseer the reader chose from the list; null means their language's own. */
  tafseerSourceId: z.string().regex(/^[a-z0-9_]+$/).max(64).nullable(),
  arabicFont: z.enum(ARABIC_FONTS),
  /** Uthmani or IndoPak; null means "this language's default" (arabic-script.ts). */
  arabicScript: z.enum(ARABIC_SCRIPTS).nullable(),
  /** Null keeps the responsive default size for each screen. */
  arabicFontSize: z.number().int().min(FONT_SIZE_LIMITS.arabic.min).max(FONT_SIZE_LIMITS.arabic.max).nullable(),
  translationFontSize: z
    .number()
    .int()
    .min(FONT_SIZE_LIMITS.translation.min)
    .max(FONT_SIZE_LIMITS.translation.max)
    .nullable(),
});

export type ReaderSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  showSurahList: true,
  showSessionPanel: true,
  showArabic: true,
  showTranslation: true,
  showTransliteration: false,
  showWordByWord: false,
  wordByWordLanguage: null,
  wordByWordByLanguage: {},
  translationId: null,
  translationByLanguage: {},
  tafseerSourceId: null,
  arabicFont: "amiri-quran",
  arabicScript: null,
  arabicFontSize: null,
  translationFontSize: null,
};

/**
 * Reads the cookie value. Anything invalid (old format, hand-edited, too
 * large) is dropped field by field, falling back to the default, so a bad
 * cookie can never break the page.
 */
export function parseReaderSettings(raw: string | undefined): ReaderSettings {
  if (!raw) return DEFAULT_READER_SETTINGS;

  let candidate: unknown;
  try {
    candidate = JSON.parse(decodeURIComponent(raw));
  } catch {
    return DEFAULT_READER_SETTINGS;
  }
  if (typeof candidate !== "object" || candidate === null) return DEFAULT_READER_SETTINGS;

  const settings = { ...DEFAULT_READER_SETTINGS };
  for (const key of Object.keys(DEFAULT_READER_SETTINGS) as (keyof ReaderSettings)[]) {
    const field = settingsSchema.shape[key].safeParse((candidate as Record<string, unknown>)[key]);
    if (field.success) (settings as Record<string, unknown>)[key] = field.data;
  }
  return settings;
}

/** The reader's chosen translation for this interface language, or null for its default. */
export function translationForLocale(settings: ReaderSettings, locale: string): string | null {
  return settings.translationByLanguage[locale] ?? null;
}

/** The reader's chosen word-by-word language for this interface language, or null for its default. */
export function wordByWordForLocale(settings: ReaderSettings, locale: string): string | null {
  return settings.wordByWordByLanguage[locale] ?? null;
}

export function withLocaleTranslation(
  settings: ReaderSettings,
  locale: string,
  translationId: string | null,
): Partial<ReaderSettings> {
  const next = { ...settings.translationByLanguage };
  if (translationId) next[locale] = translationId;
  else delete next[locale];
  return { translationByLanguage: next, translationId: null };
}

export function withLocaleWordByWord(
  settings: ReaderSettings,
  locale: string,
  languageCode: string | null,
): Partial<ReaderSettings> {
  const next = { ...settings.wordByWordByLanguage };
  if (languageCode) next[locale] = languageCode;
  else delete next[locale];
  return { wordByWordByLanguage: next, wordByWordLanguage: null };
}

/** The `document.cookie` string that saves `settings` for a year. */
export function serializeReaderSettings(settings: ReaderSettings) {
  const value = encodeURIComponent(JSON.stringify(settings));
  return `${READER_SETTINGS_COOKIE}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
}
