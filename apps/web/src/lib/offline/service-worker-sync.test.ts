import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { SUPPORTED_LOCALE_CODES } from "@/config/languages";

import { DATA_CACHE, LOCALE_PREF_PATH, PREFS_CACHE } from "./cache-names";

// public/sw.js is plain JS served as is, so it cannot import app code. These
// checks stop its copies from drifting away from the real values.
const worker = readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8");

describe("public/sw.js stays in sync", () => {
  it("knows every supported locale, and no other", () => {
    const list = /const LOCALES = new Set\(\[([\s\S]*?)\]\)/.exec(worker)?.[1] ?? "";
    const codes = [...list.matchAll(/"([a-z]+)"/g)].map((match) => match[1]);
    expect([...codes].sort()).toEqual([...SUPPORTED_LOCALE_CODES].sort());
  });

  it("uses the same cache names as the page", () => {
    expect(worker).toContain(`const DATA_CACHE = "${DATA_CACHE}"`);
    expect(worker).toContain(`const PREFS_CACHE = "${PREFS_CACHE}"`);
    expect(worker).toContain(`const LOCALE_PREF_PATH = "${LOCALE_PREF_PATH}"`);
  });
});
