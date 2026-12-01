/**
 * Downloads translated surah names ("The Opening" → "সূচনা") from the
 * quran.com API, once, into small committed JSON files:
 *
 *   pnpm data:surah-names
 *
 * Output: public/quran/surah-names/{languageCode}.json → { "1": "সূচনা", … }
 * (about 4 KB each, committed, unlike the large translation files).
 *
 * quran.com answers every language, but silently falls back to English
 * where it has no translation. Those names are dropped, so the site's own
 * English fallback applies and no file pretends to be translated.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { SUPPORTED_LOCALE_CODES } from "../src/config/languages.ts";
import type { SurahNamesFile } from "../src/types/translation.ts";

const API_URL = "https://api.quran.com/api/v4/chapters";
const SURAH_COUNT = 114;

// Languages converted from QuranEnc that have no site locale yet.
const EXTRA_LANGUAGE_CODES = ["gu", "ro"];

interface Chapter {
  id: number;
  translated_name: { language_name: string; name: string };
}

async function fetchChapters(languageCode: string): Promise<Chapter[]> {
  const response = await fetch(`${API_URL}?language=${encodeURIComponent(languageCode)}`);
  if (!response.ok) throw new Error(`${languageCode}: HTTP ${response.status}`);

  const body = (await response.json()) as { chapters?: Chapter[] };
  return body.chapters ?? [];
}

async function main() {
  const outDir = path.resolve("public/quran/surah-names");
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const codes = [...SUPPORTED_LOCALE_CODES, ...EXTRA_LANGUAGE_CODES];
  const written: string[] = [];

  // One language at a time: 58 small requests, and polite to a free API.
  for (const code of codes) {
    const chapters = await fetchChapters(code);

    const names: SurahNamesFile = {};
    for (const chapter of chapters) {
      const isTranslated = code === "en" || chapter.translated_name.language_name !== "english";
      if (isTranslated) names[chapter.id] = chapter.translated_name.name.trim();
    }

    // Partial sets are API leftovers (Arabic has 2, both repeating the Arabic
    // name), so only complete languages are kept.
    if (Object.keys(names).length < SURAH_COUNT) continue;

    await writeFile(path.join(outDir, `${code}.json`), JSON.stringify(names));
    written.push(`${code}(${Object.keys(names).length})`);
  }

  console.log(`Wrote surah names for ${written.length} languages: ${written.join(" ")}`);
  console.log("Every other language falls back to the English meaning.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
