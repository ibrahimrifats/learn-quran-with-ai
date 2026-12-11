import { readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/**
 * public/quran/media.json lists the images the iOS and Android apps download
 * to make verse cards and reels (mobile-contract.md §10). Every entry must
 * point at a real file of the stated size, so an app can show "≈ 1.3 MB"
 * and verify its download.
 */
interface MediaImage {
  id: string;
  path: string;
  use: string;
  tone: string;
  bytes: number;
}

const manifest = JSON.parse(readFileSync(path.resolve("public/quran/media.json"), "utf8")) as { version: number; images: MediaImage[] };

describe("media manifest", () => {
  it("is version 1 with unique ids", () => {
    expect(manifest.version).toBe(1);
    expect(new Set(manifest.images.map((image) => image.id)).size).toBe(manifest.images.length);
  });

  it.each(manifest.images)("$id points at a real file of the stated size", (image) => {
    expect(image.path).toMatch(/^\/cards\/[a-z0-9-]+\.(webp|png)$/);
    expect(["background", "overlay", "logo"]).toContain(image.use);
    expect(["light", "dark", "any"]).toContain(image.tone);
    expect(statSync(path.resolve("public", image.path.slice(1))).size).toBe(image.bytes);
  });
});
