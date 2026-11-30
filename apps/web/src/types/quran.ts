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
  translation: string;
}

export interface Tafseer {
  ayahNumber: number;
  languageCode: string;
  sourceName: string;
  paragraphs: string[];
}

export interface SurahDetail extends SurahSummary {
  titleArabic: string;
  translationSource: string;
  ayat: Ayah[];
}
