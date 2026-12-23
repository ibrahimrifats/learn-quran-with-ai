import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildPacks, PACKS_INDEX } from "./pack-builder.ts";
import { writeZip } from "./zip-writer.ts";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "noor-packs-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function put(relative: string, body: unknown) {
  const file = path.join(dir, "data", relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, typeof body === "string" ? body : JSON.stringify(body));
}

function seed() {
  put("manifest.json", {
    surahCount: 114,
    translations: [{ id: "bengali_test", languageCode: "bn", sourceUrl: "https://example.org/bn", ayahCount: 6236 }],
  });
  put("words/manifest.json", { glosses: [{ languageCode: "bn", languageName: "bengali", name: "Bengali", author: null }] });
  put("tafseer/manifest.json", {
    sources: [{ id: "bn_test", languageCode: "bn", name: "Tafsir", author: null, bytes: 1, fileCount: 114, version: "1" }],
  });
  for (let surah = 1; surah <= 114; surah++) {
    put(`translations/bengali_test/${surah}.json`, { surah, ayat: [{ ayah: 1, text: "পরম করুণাময়" }] });
    put(`words/gloss/bn/${surah}.json`, { surah, ayat: [] });
    put(`tafseer/bn_test/${surah}.json`, { surah, entries: [] });
  }
}

const build = (extra = {}) => buildPacks({ roots: [path.join(dir, "data")], out: path.join(dir, "out"), ...extra });

describe("writeZip", () => {
  it("is read back unchanged by the system unzip", () => {
    const text = "بِسْمِ ٱللَّهِ ".repeat(500);
    const file = path.join(dir, "a.zip");
    writeFileSync(file, writeZip([{ path: "a/2.json", body: Buffer.from("{}") }, { path: "a/1.json", body: Buffer.from(text) }]));
    execFileSync("unzip", ["-tq", file]);
    expect(execFileSync("unzip", ["-p", file, "a/1.json"], { encoding: "utf8" })).toBe(text);
  });

  it("gives the same bytes whatever the input order", () => {
    const a = { path: "a.json", body: Buffer.from("1") };
    const b = { path: "b.json", body: Buffer.from("2") };
    expect(writeZip([a, b]).equals(writeZip([b, a]))).toBe(true);
  });

  it.each(["../x", "/x", "a//b", "a\\b", "a/./b"])("refuses the unsafe path %s", (unsafe) => {
    expect(() => writeZip([{ path: unsafe, body: Buffer.alloc(0) }])).toThrow("Unsafe");
  });
});

describe("buildPacks", () => {
  it("writes one zip per source, and an index whose size and hash match the file", async () => {
    seed();
    const { index } = await build();
    expect(index.packs.map((pack) => pack.id)).toEqual(["translation:bengali_test", "gloss:bn", "tafseer:bn_test"]);
    expect(JSON.parse(readFileSync(path.join(dir, "out", PACKS_INDEX), "utf8"))).toEqual(index);
    for (const pack of index.packs) {
      const zip = readFileSync(path.join(dir, "out", pack.path));
      expect(zip.length).toBe(pack.zipBytes);
      expect(createHash("sha256").update(zip).digest("hex")).toBe(pack.sha256);
      expect(pack.fileCount).toBe(114);
    }
    const listing = execFileSync("unzip", ["-Z1", path.join(dir, "out", index.packs[0].path)], { encoding: "utf8" });
    expect(listing).toContain("translations/bengali_test/114.json");
  });

  it("rebuilds to the same names, and gives changed text a new name", async () => {
    seed();
    const first = (await build()).index;
    expect((await build()).index).toEqual(first);
    put("translations/bengali_test/1.json", { surah: 1, ayat: [] });
    const second = (await build()).index;
    expect(second.packs[0].path).not.toBe(first.packs[0].path);
    expect(second.packs[1]).toEqual(first.packs[1]);
    expect(existsSync(path.join(dir, "out", first.packs[0].path))).toBe(true);
  });

  it("fails on a missing file and keeps the old index", async () => {
    seed();
    await build();
    const before = readFileSync(path.join(dir, "out", PACKS_INDEX), "utf8");
    rmSync(path.join(dir, "data/words/gloss/bn/50.json"));
    await expect(build()).rejects.toThrow("gloss:bn");
    expect(readFileSync(path.join(dir, "out", PACKS_INDEX), "utf8")).toBe(before);
    expect((await build({ allowMissing: true })).skipped).toEqual(["gloss:bn"]);
  });

  it("never packs broken JSON", async () => {
    seed();
    put("translations/bengali_test/7.json", '{"surah":7,');
    await expect(build({ allowMissing: true })).rejects.toThrow("not valid JSON");
  });
});
