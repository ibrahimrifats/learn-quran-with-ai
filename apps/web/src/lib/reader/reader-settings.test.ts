import { describe, expect, it } from "vitest";

import {
  DEFAULT_READER_SETTINGS,
  READER_SETTINGS_COOKIE,
  parseReaderSettings,
  serializeReaderSettings,
} from "./reader-settings";

const cookieValue = (settings: object) =>
  serializeReaderSettings(settings as never).split(";")[0].slice(READER_SETTINGS_COOKIE.length + 1);

describe("reader settings cookie", () => {
  it("round-trips valid settings", () => {
    const settings = { ...DEFAULT_READER_SETTINGS, arabicFontSize: 40, translationId: "english_rwwad" };
    expect(parseReaderSettings(cookieValue(settings))).toEqual(settings);
  });

  it("falls back to defaults for a missing or broken cookie", () => {
    expect(parseReaderSettings(undefined)).toEqual(DEFAULT_READER_SETTINGS);
    expect(parseReaderSettings("%7Bnot-json")).toEqual(DEFAULT_READER_SETTINGS);
  });

  it("drops only the invalid fields, keeping the rest", () => {
    const tampered = { ...DEFAULT_READER_SETTINGS, showTranslation: false, arabicFontSize: 999, translationId: "../x" };
    const parsed = parseReaderSettings(cookieValue(tampered));
    expect(parsed.showTranslation).toBe(false);
    expect(parsed.arabicFontSize).toBeNull();
    expect(parsed.translationId).toBeNull();
  });
});
