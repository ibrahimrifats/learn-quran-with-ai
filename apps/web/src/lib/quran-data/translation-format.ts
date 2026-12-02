/**
 * "english_hilali_khan" → "Hilali Khan", for credit lines and pickers.
 * Pure, with no server-only imports, so the server and browser share it.
 */
export function formatTranslationName(translationId: string) {
  return translationId
    .split("_")
    .slice(1)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Footnote markers like "[2]" point to notes the reader does not show yet.
const FOOTNOTE_MARKER = /\s?\[\d+\]/g;

export function stripFootnoteMarkers(text: string) {
  return text.replace(FOOTNOTE_MARKER, "");
}
