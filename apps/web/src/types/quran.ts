export type RevelationPlace = "meccan" | "medinan";

export interface SurahSummary {
  number: number;
  slug: string;
  nameTransliterated: string;
  nameTranslated: string;
  nameArabic: string;
  ayahCount: number;
  juz: number;
  revelationPlace: RevelationPlace;
}

export interface Ayah {
  number: number;
  textArabic: string;
  /** As published, with its footnote markers. */
  translation: string;
  /** The translator's notes the markers point to; absent when there are none. */
  footnotes?: string;
}

export interface Tafseer {
  ayahNumber: number;
  languageCode: string;
  sourceName: string;
  /** Who wrote it and what kind of tafseer it is; null when the source has none. */
  sourceDescription: string | null;
  paragraphs: string[];
}

export interface SurahDetail extends SurahSummary {
  titleArabic: string;
  /** The translation the ayat carry, e.g. "english_saheeh". */
  translationId: string;
  translationSource: string;
  ayat: Ayah[];
}
