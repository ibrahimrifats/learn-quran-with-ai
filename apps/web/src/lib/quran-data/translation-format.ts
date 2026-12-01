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
