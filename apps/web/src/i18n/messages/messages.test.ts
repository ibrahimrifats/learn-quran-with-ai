import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { SUPPORTED_LOCALE_CODES } from "../../config/languages";

/**
 * Guards every translation against en.json, the source of truth, so a
 * contributor's typo fails here instead of on the live site.
 *
 * Allowed: missing keys (they fall back to English).
 * Not allowed: unknown keys, wrong types, changed {placeholders}, plural
 * objects without "other".
 */

// fileURLToPath, not URL.pathname: on Windows the pathname is "/E:/…", which breaks the path.
const MESSAGES_DIR = path.dirname(fileURLToPath(import.meta.url));
const PLURAL_CATEGORIES = new Set(["zero", "one", "two", "few", "many", "other"]);

type Json = string | Json[] | { [key: string]: Json };

const readJson = (file: string): Json => JSON.parse(readFileSync(path.join(MESSAGES_DIR, file), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const isObject = (value: Json): value is { [key: string]: Json } =>
  typeof value === "object" && !Array.isArray(value);
const isPluralForms = (value: Json) => isObject(value) && "other" in value;
const join = (parent: string, key: string) => (parent ? `${parent}.${key}` : key);

/** Returns human-readable problems, e.g. "surahs.found: missing {count}". */
function compare(english: Json, translated: Json, keyPath: string): string[] {
  if (typeof english === "string") {
    if (typeof translated !== "string") return [`${keyPath}: must be text`];
    const expected = placeholders(english).join(",");
    const actual = placeholders(translated).join(",");
    return expected === actual ? [] : [`${keyPath}: placeholders {${actual}} must be {${expected}}`];
  }

  if (Array.isArray(english)) {
    if (!Array.isArray(translated)) return [`${keyPath}: must be a list`];
    if (translated.length !== english.length) return [`${keyPath}: must have ${english.length} items`];
    return english.flatMap((item, i) => compare(item, translated[i], `${keyPath}[${i}]`));
  }

  if (!isObject(translated)) return [`${keyPath}: must be an object`];

  // Plural forms: any CLDR category is fine (Arabic needs few/many), but
  // "other" is required and every form keeps English's placeholders.
  if (isPluralForms(english)) {
    if (!("other" in translated)) return [`${keyPath}: plural needs an "other" form`];
    const expected = placeholders(String(english.other)).join(",");
    return Object.entries(translated).flatMap(([category, form]) => {
      if (!PLURAL_CATEGORIES.has(category)) return [`${keyPath}.${category}: unknown plural category`];
      if (typeof form !== "string") return [`${keyPath}.${category}: must be text`];
      return placeholders(form).join(",") === expected ? [] : [`${keyPath}.${category}: placeholders must be {${expected}}`];
    });
  }

  const unknown = Object.keys(translated)
    .filter((key) => !(key in english))
    .map((key) => `${join(keyPath, key)}: unknown key (add it to en.json first)`);

  const nested = Object.keys(english)
    .filter((key) => key in translated)
    .flatMap((key) => compare(english[key], translated[key], join(keyPath, key)));

  return [...unknown, ...nested];
}

const english = readJson("en.json");
const translationFiles = readdirSync(MESSAGES_DIR).filter((file) => file.endsWith(".json") && file !== "en.json");

describe("UI translations", () => {
  it("only uses supported locale codes as file names", () => {
    const unknown = translationFiles.map((file) => file.replace(".json", "")).filter((code) => !SUPPORTED_LOCALE_CODES.includes(code));
    expect(unknown).toEqual([]);
  });

  it.each(translationFiles)("%s matches the shape of en.json", (file) => {
    expect(compare(english, readJson(file), "")).toEqual([]);
  });
});
