import { describe, expect, it } from "vitest";

import { buildMobilePacksCatalog } from "./packs-catalog";

describe("buildMobilePacksCatalog", () => {
  it("combines translations, glosses, tafseer, and audio into a uniform catalog", () => {
    const packs = buildMobilePacksCatalog({
      dataBaseUrl: "https://cdn.example/quran/",
      audioBaseUrl: "https://audio.example/Alafasy_128kbps/",
      translationsManifest: {
        surahCount: 114,
        translations: [
          {
            id: "bengali_rwwad",
            languageCode: "bn",
            sourceUrl: "https://quranenc.com/en/browse/bengali_rwwad",
            ayahCount: 6236,
          },
        ],
      },
      wordsManifest: {
        source: { retrievedAt: "2026-12-08" },
        glosses: [
          { languageCode: "bn", languageName: "bengali", name: "Bengali wbw", author: null },
        ],
      },
      tafseerManifest: {
        version: "2026-12-13",
        generatedAt: "2026-12-13T00:00:00Z",
        sources: [
          {
            id: "bn-ibn-kathir",
            languageCode: "bn",
            name: "Tafsir Ibn Kathir",
            author: "Ibn Kathir",
            bytes: 12_345_678,
            fileCount: 114,
            version: "2026-12-13",
          },
        ],
      },
      audioSizesManifest: {
        reciter: "alafasy-128kbps",
        bytes: [1000, 2000, 3000],
      },
    });

    expect(packs).toHaveLength(4);
    expect(packs[0]).toMatchObject({
      id: "translation:bengali_rwwad",
      kind: "translation",
      language: "bn",
      urlTemplate: "https://cdn.example/quran/translations/bengali_rwwad/{surah}.json",
    });
    expect(packs[1]).toMatchObject({
      id: "gloss:bn",
      kind: "gloss",
      version: "2026-12-08",
      urlTemplate: "https://cdn.example/quran/words/gloss/bn/{surah}.json",
    });
    expect(packs[2]).toMatchObject({
      id: "tafseer:bn-ibn-kathir",
      kind: "tafseer",
      bytes: 12_345_678,
      urlTemplate: "https://cdn.example/quran/tafseer/bn-ibn-kathir/{surah}.json",
    });
    expect(packs[3]).toMatchObject({
      id: "audio:alafasy-128kbps",
      kind: "audio",
      bytes: 6000,
      surahBytes: [1000, 2000, 3000],
      urlTemplate: "https://audio.example/Alafasy_128kbps/{surah3}{ayah3}.mp3",
    });
  });

  it("handles missing manifests gracefully", () => {
    const packs = buildMobilePacksCatalog({
      dataBaseUrl: "https://cdn.example/quran",
      audioBaseUrl: "https://audio.example/Alafasy_128kbps",
      translationsManifest: null,
      wordsManifest: null,
      audioSizesManifest: null,
      tafseerManifest: null,
    });
    expect(packs).toEqual([]);
  });
});
