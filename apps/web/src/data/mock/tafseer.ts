import type { Tafseer } from "@/types/quran";

/**
 * Placeholder text only, so the tafseer UI can be designed. Real tafseer
 * must come from a verified source on your server, never from this file.
 * Ayat without an entry show the "coming soon" state.
 */
const PLACEHOLDER_PARAGRAPHS = [
  "This is placeholder tafseer text for designing the layout. Replace it with verified tafseer from your server.",
  "A second paragraph shows how longer commentary wraps and how spacing between paragraphs looks on every screen size.",
];

export const MOCK_TAFSEER_BY_SURAH: Record<string, Tafseer[]> = {
  "al-fatihah": [1, 2].map((ayahNumber) => ({
    ayahNumber,
    languageCode: "en",
    sourceName: "Sample tafseer",
    paragraphs: PLACEHOLDER_PARAGRAPHS,
  })),
};
