/**
 * Context for tadabbur (reflection): verified, attributed sources only.
 * Never AI-written (INVARIANT 2). The data follows data/schemas/surah-info*.schema.json.
 * No data yet (the Maududi introductions were removed, maintainer 2026-12-08):
 * the Tadabbur sheet says "coming soon" until verified files are added.
 */

/** One heading of a surah introduction ("Name", "Period of Revelation", …) and its text. */
export interface SurahInfoSection {
  /** Null for text before the first heading. */
  heading: string | null;
  paragraphs: string[];
}

/** surah-info/{lang}/{surah}.json */
export interface SurahInfoFile {
  surah: number;
  languageCode: string;
  /** The work as its publisher names it, e.g. "Sayyid Abul Ala Maududi - Tafhim al-Qur'an". */
  source: string;
  edition?: string;
  pages?: string;
  summary: string;
  sections: SurahInfoSection[];
}

/** surah-info/manifest.json */
export interface SurahInfoManifest {
  provider: { name: string; url?: string; license?: string; retrievedAt?: string };
  languages: {
    languageCode: string;
    author: string;
    translator?: string;
    source: string;
    /** The surahs this language has; the others fall back to English. */
    surahs: number[];
  }[];
}
