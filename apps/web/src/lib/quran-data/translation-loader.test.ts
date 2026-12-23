import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));

const files = new Map<string, unknown>();
vi.mock("./data-source", () => ({
  quranDataSource: { readJson: async (path: string) => files.get(path) ?? null },
}));

const Sentry = await import("@sentry/nextjs");
const { getSurahAyat, getTranslationSurah } = await import("./translation-loader");

const translationFile = (translationId: string, text: string) => ({
  translationId,
  publisher: "Rowwad Translation Center",
  version: "1.1.4",
  ayat: [{ ayah: 1, text, footnotes: "[1] A note." }],
});

beforeEach(() => {
  files.clear();
  vi.mocked(Sentry.captureMessage).mockClear();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  files.set("manifest.json", {
    translations: [
      { id: "english_saheeh", languageCode: "en" },
      { id: "bengali_rwwad", languageCode: "bn" },
    ],
  });
  files.set("arabic/112.json", { ayat: [{ ayah: 1, text: "قُلْ هُوَ ٱللَّهُ أَحَدٌ" }] });
  files.set("translations/english_saheeh/112.json", translationFile("english_saheeh", "Say, He is Allah, One"));
});

describe("getTranslationSurah", () => {
  it("rejects an id the manifest does not list (allowlist)", async () => {
    await expect(getTranslationSurah("../../secrets", 112)).resolves.toEqual({ status: "unknown" });
  });

  it("tells a listed translation whose file is missing apart from an unknown id", async () => {
    await expect(getTranslationSurah("bengali_rwwad", 112)).resolves.toEqual({ status: "missing" });
  });
});

describe("getSurahAyat", () => {
  it("uses the requested translation when its file exists", async () => {
    files.set("translations/bengali_rwwad/112.json", translationFile("bengali_rwwad", "বলুন, তিনি আল্লাহ"));

    const result = await getSurahAyat(112, "bengali_rwwad");

    expect(result.translationId).toBe("bengali_rwwad");
    expect(result.credit).toBe("QuranEnc.com · Rowwad Translation Center · v1.1.4");
    expect(result.ayat[0].footnotes).toBe("[1] A note.");
    expect(result.ayat[0].translation).toBe("বলুন, তিনি আল্লাহ");
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });

  it("falls back to English and reports a missing translation once", async () => {
    const result = await getSurahAyat(112, "bengali_rwwad");
    await getSurahAyat(112, "bengali_rwwad");

    expect(result.translationId).toBe("english_saheeh");
    expect(result.ayat[0].translation).toBe("Say, He is Allah, One");
    expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      expect.stringContaining("bengali_rwwad"),
      expect.objectContaining({ level: "warning" }),
    );
  });

  it("does not report an unknown id, it just falls back", async () => {
    const result = await getSurahAyat(112, "no_such_translation");

    expect(result.translationId).toBe("english_saheeh");
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});
