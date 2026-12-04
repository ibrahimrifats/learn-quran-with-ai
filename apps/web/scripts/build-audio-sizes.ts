/**
 * Writes public/quran/audio-sizes.json: the download size of each surah's
 * recitation audio, so Settings can say "Al-Baqarah ≈ 112 MB" before a
 * reader decides to download it.
 *
 *   pnpm data:audio-sizes
 *
 * No network: sizes are derived from the committed word timings. EveryAyah's
 * Alafasy files are 128 kbps CBR, so an ayah is 16 bytes per millisecond plus
 * about 3 KB of framing. Checked against real Content-Length on 2:282, 36:1,
 * 55:13, 112:1 and 114:6: within 2%. Ayat without timings get their surah's
 * average, so every surah has a size.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type { SurahTimingsFile } from "../src/types/recitation-timing.ts";

const SURAH_COUNT = 114;
const BYTES_PER_MS = 16; // 128 kbps
const FRAMING_BYTES = 3_000;

export function estimateSurahBytes(file: SurahTimingsFile, ayahCount: number) {
  const timed = Object.values(file.ayat)
    .filter((words) => words.length > 0)
    .map((words) => words[words.length - 1][1] * BYTES_PER_MS + FRAMING_BYTES);

  if (timed.length === 0) return 0;

  const total = timed.reduce((sum, bytes) => sum + bytes, 0);
  const average = total / timed.length;
  return Math.round(total + average * Math.max(0, ayahCount - timed.length));
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, "utf8")) as T;
}

async function main() {
  const dataDir = path.resolve("public/quran");
  const bytes: number[] = [];

  for (let surah = 1; surah <= SURAH_COUNT; surah += 1) {
    const [timings, arabic] = await Promise.all([
      readJson<SurahTimingsFile>(path.join(dataDir, "timings", `${surah}.json`)),
      readJson<{ ayat: unknown[] }>(path.join(dataDir, "arabic", `${surah}.json`)),
    ]);
    bytes.push(estimateSurahBytes(timings, arabic.ayat.length));
  }

  const output = { reciter: "alafasy-128kbps", bytes };
  await writeFile(path.join(dataDir, "audio-sizes.json"), `${JSON.stringify(output)}\n`);

  const totalMb = bytes.reduce((sum, value) => sum + value, 0) / 1024 / 1024;
  console.log(`Wrote audio-sizes.json: ${SURAH_COUNT} surahs, ≈ ${totalMb.toFixed(0)} MB in total.`);
}

// pathToFileURL, not `file://${argv}`: the latter never matches on Windows.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
