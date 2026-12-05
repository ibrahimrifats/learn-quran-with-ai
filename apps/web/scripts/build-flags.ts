/**
 * Copies the flag SVGs the language list uses into public/flags/, once:
 *
 *   pnpm data:flags
 *
 * Output: public/flags/{countryCode}.svg (3:2, a few hundred bytes each,
 * committed). Source: country-flag-icons (MIT). Images instead of flag
 * emoji because Windows has no flag glyphs and shows bare letters ("GH").
 * Run again after adding a language with a new flag.
 */
import { copyFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { SUPPORTED_LANGUAGES } from "../src/config/languages.ts";
import { flagCountryCode } from "../src/lib/flag-country.ts";

const SOURCE_DIR = path.join("node_modules", "country-flag-icons", "3x2");
const OUTPUT_DIR = path.join("public", "flags");

const codes = new Set(
  SUPPORTED_LANGUAGES.map((language) => flagCountryCode(language.flag)).filter((code) => code !== null),
);

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR, { recursive: true });

for (const code of codes) {
  await copyFile(path.join(SOURCE_DIR, `${code.toUpperCase()}.svg`), path.join(OUTPUT_DIR, `${code}.svg`));
}

console.log(`Copied ${codes.size} flags to ${OUTPUT_DIR}`);
