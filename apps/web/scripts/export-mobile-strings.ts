/**
 * Exports the web's UI text to the native apps:
 *
 *   pnpm data:mobile-strings --ios <dir> --android <dir>
 *
 * --ios      writes {code}.lproj/Noor.strings (+ Noor.stringsdict) and L10nKeys.swift
 *            e.g. ../../../noor-quran-iOS-app/Packages/NoorKit/Sources/NoorI18n
 * --android  writes values/strings.xml and values-{code}/strings.xml
 *            e.g. ../../../noor-quran-android-app/core/i18n/src/main/res
 *
 * Either flag may be left out. Output folders are rewritten each run, so a
 * removed key or language disappears from the apps too. See
 * scripts/mobile-strings/convert.ts for how the formats map.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { androidValuesFolder, argumentTable, flattenMessages, matchingEntries } from "./mobile-strings/convert.ts";
import {
  assertUniqueAndroidNames,
  renderAndroid,
  renderStrings,
  renderStringsdict,
  renderSwiftKeys,
} from "./mobile-strings/render.ts";

const MESSAGES_DIR = path.resolve("src/i18n/messages");
const SOURCE_LOCALE = "en";

async function readLocales() {
  const files = (await readdir(MESSAGES_DIR)).filter((name) => name.endsWith(".json")).sort();
  const locales = new Map<string, ReturnType<typeof flattenMessages>>();
  for (const file of files) {
    const messages: unknown = JSON.parse(await readFile(path.join(MESSAGES_DIR, file), "utf8"));
    locales.set(path.basename(file, ".json"), flattenMessages(messages));
  }
  return locales;
}

async function writeIos(outDir: string, locales: Awaited<ReturnType<typeof readLocales>>) {
  const source = locales.get(SOURCE_LOCALE)!;
  const args = argumentTable(source);

  const resources = path.join(outDir, "Resources");
  await rm(resources, { recursive: true, force: true });

  for (const [code, messages] of locales) {
    const folder = path.join(resources, `${code}.lproj`);
    await mkdir(folder, { recursive: true });
    const entries = matchingEntries(source, messages);
    await writeFile(path.join(folder, "Noor.strings"), renderStrings(entries, args));
    const plurals = renderStringsdict(entries, args);
    if (plurals) await writeFile(path.join(folder, "Noor.stringsdict"), plurals);
  }

  await writeFile(path.join(outDir, "L10nKeys.swift"), renderSwiftKeys(source, args));
}

async function writeAndroid(resDir: string, locales: Awaited<ReturnType<typeof readLocales>>) {
  const source = locales.get(SOURCE_LOCALE)!;
  const args = argumentTable(source);
  assertUniqueAndroidNames(source);

  for (const entry of await readdir(resDir).catch(() => [])) {
    if (entry === "values" || entry.startsWith("values-")) {
      await rm(path.join(resDir, entry, "strings.xml"), { force: true });
    }
  }

  for (const [code, messages] of locales) {
    const folder = path.join(resDir, androidValuesFolder(code, SOURCE_LOCALE));
    await mkdir(folder, { recursive: true });
    const isSource = code === SOURCE_LOCALE;
    await writeFile(path.join(folder, "strings.xml"), renderAndroid(matchingEntries(source, messages), args, isSource));
  }
}

async function main() {
  const { values } = parseArgs({ options: { ios: { type: "string" }, android: { type: "string" } } });
  if (!values.ios && !values.android) {
    throw new Error("Give --ios <dir> and/or --android <dir> (see the comment at the top of this script).");
  }

  const locales = await readLocales();
  if (!locales.has(SOURCE_LOCALE)) throw new Error(`${SOURCE_LOCALE}.json is missing`);

  if (values.ios) await writeIos(path.resolve(values.ios), locales);
  if (values.android) await writeAndroid(path.resolve(values.android), locales);

  console.log(`Exported ${locales.size} languages (${locales.get(SOURCE_LOCALE)!.size} keys).`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
