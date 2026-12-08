/**
 * Imports the 20 Noor verse cards from the design canvas export, once:
 *
 *   pnpm cards:import
 *
 * Input:  design/verse-cards/canvas-exports/Tafseer Coming Soon Card (3).html
 *         (a packed page: each card is itself a packed page with its HTML,
 *         script and images, gzip + base64 inside JSON).
 * Output: src/components/verse-cards/noor/noor-templates.generated.ts
 *
 * The designer's HTML is kept as is (that is what makes the cards exact).
 * Only three things change, all mechanical:
 *   - image ids → files in public/cards/ (matched by content hash)
 *   - font names → the CSS variables our self-hosted fonts use
 *   - sc-camel-* attributes → their SVG names (viewBox, patternUnits)
 * The sizing numbers (T) are read from each card's script.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const SOURCE = path.resolve("../../design/verse-cards/canvas-exports/Tafseer Coming Soon Card (3).html");
const OUTPUT = path.resolve("src/components/verse-cards/noor/noor-templates.generated.ts");

/** md5 (first 8) of each design image → our file. Checked by hand against the cards that use them. */
const IMAGES: Record<string, string> = {
  beeb1cca: "/cards/paper-cream.webp",
  bbeb14a8: "/cards/paper-cool.webp",
  "7a0c8c41": "/cards/paper-navy.webp",
  "82735135": "/cards/night-portrait.webp",
  "02151eb3": "/cards/grain.png",
  "651a898e": "/cards/noor-logo-color.png",
  "2d3a7566": "/cards/noor-logo-white.png",
};

/** Longest names first, so "'Amiri Quran'" is replaced before "Amiri". */
const FONTS: [RegExp, string][] = [
  // The verse itself: the reader's Arabic font choice wins when set (--card-arabic-font, card-frame.tsx).
  [/'Amiri Quran', Amiri, serif/g, "var(--card-arabic-font, var(--font-amiri-quran)), var(--card-font-amiri), serif"],
  [/'Amiri Quran'/g, "var(--font-amiri-quran)"],
  [/'Crimson Text', Georgia, serif/g, "var(--card-font-crimson), Georgia, serif"],
  [/'Crimson Text'/g, "var(--card-font-crimson)"],
  [/'Noto Serif Bengali'/g, "var(--card-font-noto-serif-bengali)"],
  [/'Hind Siliguri'/g, "var(--card-font-hind-siliguri)"],
  [/Inter, system-ui, sans-serif/g, "var(--card-font-inter), system-ui, sans-serif"],
  [/'Inter'/g, "var(--card-font-inter)"],
  [/Amiri, serif/g, "var(--card-font-amiri), serif"],
  [/'Amiri'/g, "var(--card-font-amiri)"],
];

interface BundleEntry {
  mime: string;
  compressed: boolean;
  data: string;
}

function scriptBlock(html: string, type: string) {
  const match = html.match(new RegExp(`<script type="${type.replace("/", "\\/")}">([\\s\\S]*?)</script>`));
  if (!match) throw new Error(`No ${type} block`);
  return JSON.parse(match[1]) as unknown;
}

function unpack(entry: BundleEntry) {
  const raw = Buffer.from(entry.data, "base64");
  return entry.compressed ? gunzipSync(raw) : raw;
}

const decodeEntities = (text: string) =>
  text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

function importCard(pageHtml: string) {
  const manifest = scriptBlock(pageHtml, "__bundler/manifest") as Record<string, BundleEntry>;
  const template = scriptBlock(pageHtml, "__bundler/template") as string;

  const title = template.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
  const [, number, name] = title.match(/^Verse card (\d+) · (.+)$/) ?? [];
  if (!number) throw new Error(`Unexpected card title: ${title}`);

  let body = template.slice(template.indexOf("</helmet>") + "</helmet>".length, template.indexOf("</x-dc>")).trim();

  for (const [uuid, entry] of Object.entries(manifest)) {
    if (!entry.mime.startsWith("image/") || !body.includes(uuid)) continue;
    const hash = createHash("md5").update(unpack(entry)).digest("hex").slice(0, 8);
    const file = IMAGES[hash];
    if (!file) throw new Error(`Card ${number}: unknown image ${hash}`);
    body = body.replaceAll(uuid, file);
  }
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/.test(body)) throw new Error(`Card ${number}: an asset was not replaced`);

  for (const [pattern, replacement] of FONTS) body = body.replace(pattern, replacement);
  body = body.replace(/sc-camel-view-box=/g, "viewBox=").replace(/sc-camel-pattern-units=/g, "patternUnits=");

  const script = decodeEntities(template.slice(template.indexOf("class Component")));
  const sizing = script.match(/const T = (\{.*?\});/)?.[1];
  if (!sizing) throw new Error(`Card ${number}: no sizing numbers`);
  const T = JSON.parse(sizing) as Record<string, number | string>;
  for (const key of ["enFont", "bnFont"]) {
    let font = String(T[key]);
    for (const [pattern, replacement] of FONTS) font = font.replace(pattern, replacement);
    T[key] = font;
  }

  return { number: Number(number), name, T, html: body };
}

async function main() {
  const outer = await readFile(SOURCE, "utf8");
  const manifest = scriptBlock(outer, "__bundler/manifest") as Record<string, BundleEntry>;
  const order = scriptBlock(outer, "__bundler/page_order") as string[];

  const cards = order.map((id) => importCard(unpack(manifest[id]).toString("utf8")));
  if (cards.length !== 20) throw new Error(`Expected 20 cards, found ${cards.length}`);

  const source = [
    "// Generated by scripts/verse-cards/import-noor-cards.ts from the design canvas. Do not edit by hand:",
    "// change the design and run `pnpm cards:import`.",
    'import type { NoorTemplateSource } from "./noor-template";',
    "",
    `export const NOOR_TEMPLATE_SOURCES: NoorTemplateSource[] = ${JSON.stringify(cards, null, 1)};`,
    "",
  ].join("\n");
  await writeFile(OUTPUT, source);
  console.log(`Imported ${cards.length} cards → ${path.relative(process.cwd(), OUTPUT)} (${Math.round(source.length / 1024)} KB)`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
