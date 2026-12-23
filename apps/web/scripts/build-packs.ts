/**
 * Builds the language packs the phone apps download: one zip per translation,
 * word-by-word language and tafseer, plus packs/index.v1.json.
 *
 *   pnpm data:packs                              every pack on this machine, into .packs/
 *   pnpm data:packs --strict --root DIR --out DIR    on the server (deploy/build-quran-packs.sh)
 *
 * --root may repeat; the first folder that has a file wins. --strict fails if
 * any pack is incomplete, so readers never lose a language by accident.
 * Contract: docs/api/mobile-contract.md, section 12.
 */
import { parseArgs } from "node:util";

import { buildPacks } from "./packs/pack-builder.ts";

async function main() {
  const { values } = parseArgs({
    options: {
      root: { type: "string", multiple: true, default: ["public/quran"] },
      out: { type: "string", default: ".packs" },
      strict: { type: "boolean", default: false },
    },
  });
  const { index, skipped } = await buildPacks({ roots: values.root, out: values.out, allowMissing: !values.strict });
  const megabytes = index.packs.reduce((sum, pack) => sum + pack.zipBytes, 0) / 1_000_000;
  console.log(`Wrote ${index.packs.length} packs (${megabytes.toFixed(1)} MB) to ${values.out}/packs`);
  if (skipped.length > 0) console.log(`Skipped ${skipped.length} packs whose files are not on this machine`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
