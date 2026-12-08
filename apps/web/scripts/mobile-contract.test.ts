/**
 * Guards the native apps' data contract (docs/api/mobile-contract.md):
 * app-config.json keeps its shape, and the fixtures the apps test against
 * are still byte-for-byte the files this repo serves.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { MOCK_SURAH_LIST } from "../src/data/mock/surah-list.ts";

import { CONTRACT_FIXTURES, FIXTURES_DIR, QURAN_DIR, SURAH_INDEX_FILE, SURAH_INDEX_VERSION } from "./mobile-contract.ts";

const httpsUrl = z.url({ protocol: /^https$/ });
const semver = z.string().regex(/^\d+\.\d+\.\d+$/);

/** Mirrors data/schemas/app-config.schema.json. */
const AppConfig = z.strictObject({
  contractVersion: z.literal(1),
  data: z.strictObject({ baseUrls: z.array(z.union([z.literal("{supabaseStorage}"), httpsUrl])).min(1) }),
  api: z.strictObject({ baseUrl: httpsUrl }),
  audio: z.strictObject({
    reciter: z.string().min(1),
    sources: z.array(httpsUrl).min(1),
    startTimeoutMs: z.number().int().min(1000).max(30000),
  }),
  minAppVersion: z.strictObject({ ios: semver, android: semver }),
  features: z.record(z.string(), z.boolean()),
});

const readJson = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));

describe("app-config.json", () => {
  const config = readJson(path.join(QURAN_DIR, "app-config.json"));

  it("matches the contract", () => {
    expect(() => AppConfig.parse(config)).not.toThrow();
  });

  it("never lists a URL with a trailing slash (apps append /SSSAAA.mp3 and /arabic/1.json)", () => {
    const { data, audio, api } = AppConfig.parse(config);
    for (const url of [...data.baseUrls, ...audio.sources, api.baseUrl]) expect(url.endsWith("/")).toBe(false);
  });
});

describe("surahs.json", () => {
  it("is the site's surah list (run pnpm data:mobile-contract when it changes)", () => {
    expect(readJson(path.join(QURAN_DIR, SURAH_INDEX_FILE))).toEqual({
      version: SURAH_INDEX_VERSION,
      surahs: MOCK_SURAH_LIST,
    });
  });
});

describe("contract fixtures", () => {
  it.each(CONTRACT_FIXTURES)("%s is a current copy (run pnpm data:mobile-contract)", (relative) => {
    const fixture = path.join(FIXTURES_DIR, relative);
    expect(existsSync(fixture)).toBe(true);
    expect(readFileSync(fixture, "utf8")).toBe(readFileSync(path.join(QURAN_DIR, relative), "utf8"));
  });
});
