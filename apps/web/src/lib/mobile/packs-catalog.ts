/**
 * Pure builder for the mobile downloadable packs catalog (`GET /api/mobile/v1/packs`).
 * Combines `manifest.json`, `words/manifest.json`, `audio-sizes.json`, and
 * `tafseer/manifest.json` into one uniform list of packs for iOS and Android.
 */

export interface TranslationManifest {
  surahCount: number;
  translations: Array<{
    id: string;
    languageCode: string;
    sourceUrl: string;
    ayahCount: number;
  }>;
}

export interface WordsManifest {
  source?: { retrievedAt?: string };
  glosses: Array<{
    languageCode: string;
    languageName: string;
    name: string;
    author: string | null;
  }>;
}

export interface AudioSizesManifest {
  reciter: string;
  bytes: number[];
}

export interface TafseerPackManifest {
  version: string;
  generatedAt: string;
  sources: Array<{
    id: string;
    languageCode: string;
    name: string;
    author: string | null;
    bytes: number;
    fileCount: number;
    version: string;
  }>;
}

export type PackKind = "translation" | "gloss" | "tafseer" | "audio";

export interface MobilePack {
  id: string;
  kind: PackKind;
  language: string | null;
  name: string;
  author?: string | null;
  version: string;
  bytes: number | null;
  fileCount: number;
  urlTemplate: string;
  surahBytes?: number[];
}

export interface BuildPacksInput {
  dataBaseUrl: string;
  audioBaseUrl: string;
  translationsManifest: TranslationManifest | null;
  wordsManifest: WordsManifest | null;
  audioSizesManifest: AudioSizesManifest | null;
  tafseerManifest: TafseerPackManifest | null;
}

const trimSlashes = (url: string) => url.replace(/\/+$/, "");

export function buildMobilePacksCatalog(input: BuildPacksInput): MobilePack[] {
  const dataBase = trimSlashes(input.dataBaseUrl);
  const audioBase = trimSlashes(input.audioBaseUrl);
  const packs: MobilePack[] = [];

  if (input.translationsManifest) {
    const surahCount = input.translationsManifest.surahCount || 114;
    for (const tr of input.translationsManifest.translations) {
      packs.push({
        id: `translation:${tr.id}`,
        kind: "translation",
        language: tr.languageCode,
        name: tr.id,
        version: "1",
        bytes: null,
        fileCount: surahCount,
        urlTemplate: `${dataBase}/translations/${tr.id}/{surah}.json`,
      });
    }
  }

  if (input.wordsManifest) {
    const version = input.wordsManifest.source?.retrievedAt ?? "1";
    for (const gloss of input.wordsManifest.glosses) {
      packs.push({
        id: `gloss:${gloss.languageCode}`,
        kind: "gloss",
        language: gloss.languageCode,
        name: gloss.name,
        author: gloss.author,
        version,
        bytes: null,
        fileCount: 114,
        urlTemplate: `${dataBase}/words/gloss/${gloss.languageCode}/{surah}.json`,
      });
    }
  }

  if (input.tafseerManifest) {
    for (const src of input.tafseerManifest.sources) {
      packs.push({
        id: `tafseer:${src.id}`,
        kind: "tafseer",
        language: src.languageCode,
        name: src.name,
        author: src.author,
        version: src.version || input.tafseerManifest.version,
        bytes: src.bytes,
        fileCount: src.fileCount,
        urlTemplate: `${dataBase}/tafseer/${src.id}/{surah}.json`,
      });
    }
  }

  if (input.audioSizesManifest && input.audioSizesManifest.bytes.length > 0) {
    const totalBytes = input.audioSizesManifest.bytes.reduce((sum, n) => sum + n, 0);
    packs.push({
      id: `audio:${input.audioSizesManifest.reciter}`,
      kind: "audio",
      language: "ar",
      name: input.audioSizesManifest.reciter,
      version: "1",
      bytes: totalBytes,
      fileCount: 6236,
      urlTemplate: `${audioBase}/{surah3}{ayah3}.mp3`,
      surahBytes: input.audioSizesManifest.bytes,
    });
  }

  return packs;
}
