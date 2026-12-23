import type { TranslationSurahFile } from "@/types/translation";

/**
 * "english_hilali_khan" → "Hilali Khan", for pickers, and for credit lines
 * when a file from before the credits has no publisher.
 * Pure, with no server-only imports, so the server and browser share it.
 */
export function formatTranslationName(translationId: string) {
  return translationId
    .split("_")
    .slice(1)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * "QuranEnc.com · Rowwad Translation Center · v1.1.4". QuranEnc lets us use
 * its texts when the source, the name and the version stand where the text is.
 */
export function translationCredit(file: Pick<TranslationSurahFile, "translationId" | "publisher" | "version">) {
  const publisher = file.publisher ?? formatTranslationName(file.translationId);
  return ["QuranEnc.com", publisher, file.version && `v${file.version}`].filter(Boolean).join(" · ");
}

export function translationSourceUrl(translationId: string) {
  return `https://quranenc.com/en/browse/${translationId}`;
}

// Footnote markers like "[2]" point to the notes under the ayah.
const FOOTNOTE_MARKER = /\s?\[\d+\]/g;

/** For places that quote an ayah without its notes: search, cards and copied text. */
export function stripFootnoteMarkers(text: string) {
  return text.replace(FOOTNOTE_MARKER, "");
}
