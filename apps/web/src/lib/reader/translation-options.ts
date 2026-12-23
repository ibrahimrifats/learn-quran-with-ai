import { formatTranslationName } from "@/lib/quran-data/translation-format";
import type { Language } from "@/types/language";
import type { TranslationInfo } from "@/types/translation";

export interface TranslationOption {
  id: string;
  /** e.g. "Saheeh" */
  label: string;
  languageCode: string;
  /** Language name in the visitor's interface language, e.g. "ইংরেজি" in Bengali. */
  languageName: string;
}

export function languageNameFor(code: string, uiLocale: string, languages: Language[]) {
  try {
    const name = new Intl.DisplayNames([uiLocale, "en"], { type: "language" }).of(code);
    // Intl returns the code itself for languages it doesn't know (e.g. "mdh").
    if (name && name !== code) return name;
  } catch {
    // Invalid locale or code: fall through to our own list.
  }
  return languages.find((language) => language.code === code)?.nameNative ?? code;
}

/**
 * The translations for the settings picker: the visitor's language first,
 * then English, then every other language alphabetically. Built on the
 * server, so the browser receives a small ready-to-render list.
 */
export function buildTranslationOptions(
  translations: TranslationInfo[],
  languages: Language[],
  uiLocale: string,
): TranslationOption[] {
  const collator = new Intl.Collator(uiLocale);
  const rank = (code: string) => (code === uiLocale ? 0 : code === "en" ? 1 : 2);

  return translations
    .map((translation) => ({
      id: translation.id,
      label: translation.publisher ?? formatTranslationName(translation.id),
      languageCode: translation.languageCode,
      languageName: languageNameFor(translation.languageCode, uiLocale, languages),
    }))
    .sort(
      (a, b) =>
        rank(a.languageCode) - rank(b.languageCode) ||
        collator.compare(a.languageName, b.languageName) ||
        collator.compare(a.label, b.label),
    );
}
