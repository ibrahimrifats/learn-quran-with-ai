import "server-only";

import { cacheLife } from "next/cache";

import { quranDataSource } from "./data-source";

/**
 * Server reads of the mushaf files. Printed pages never change, so each file
 * is read once and kept ("max"); mushaf pages can then be prerendered and
 * served from cache like surah pages. Paths come only from
 * StaticMushafReader, which checks the mushaf and page first.
 */
export async function readMushafJson(relativePath: string): Promise<unknown> {
  "use cache";
  cacheLife("max");

  return quranDataSource.readJson(relativePath);
}
