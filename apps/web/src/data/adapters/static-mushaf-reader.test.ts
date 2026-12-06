import { describe, expect, it, vi } from "vitest";

import { defaultMushafFor, parseMushafPage } from "@/lib/mushaf/mushaf-config";
import type { MushafId } from "@/types/mushaf";

import { fetchJsonLoader, StaticMushafReader, type JsonLoader } from "./static-mushaf-reader";

const loaderOf = (files: Record<string, unknown>) =>
  vi.fn<JsonLoader>((relativePath) => Promise.resolve(files[relativePath] ?? null));

describe("StaticMushafReader", () => {
  it("reads a page and the index from their files", async () => {
    const load = loaderOf({
      "mushaf/madani/pages/2.json": { mushaf: "madani", page: 2, lines: [] },
      "mushaf/indopak/index.json": { mushaf: "indopak", pageCount: 610 },
    });
    const reader = new StaticMushafReader(load);

    expect((await reader.getPage("madani", 2))?.page).toBe(2);
    expect((await reader.getIndex("indopak"))?.pageCount).toBe(610);
  });

  it("never builds a path from an unknown mushaf or an out-of-range page", async () => {
    const load = loaderOf({});
    const reader = new StaticMushafReader(load);

    expect(await reader.getPage("../../secrets" as MushafId, 1)).toBeNull();
    expect(await reader.getPage("madani", 605)).toBeNull();
    expect(await reader.getPage("madani", 0)).toBeNull();
    expect(await reader.getPage("madani", 1.5)).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it("loads each page once, and tries again after a failure", async () => {
    const load = loaderOf({ "mushaf/madani/pages/3.json": { page: 3 } });
    const reader = new StaticMushafReader(load);

    await Promise.all([reader.getPage("madani", 3), reader.getPage("madani", 3)]);
    expect(load).toHaveBeenCalledTimes(1);

    const failing = vi.fn<JsonLoader>(() => Promise.reject(new TypeError("offline")));
    const offline = new StaticMushafReader(failing);
    expect(await offline.getPage("madani", 4)).toBeNull();
    await offline.getPage("madani", 4);
    expect(failing).toHaveBeenCalledTimes(2);
  });
});

describe("fetchJsonLoader", () => {
  it("fetches under the data base URL and returns null on 404", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      String(url).endsWith("1.json") ? new Response('{"page":1}') : new Response("", { status: 404 }),
    );
    const load = fetchJsonLoader("/quran", fetcher as typeof fetch);

    expect(await load("mushaf/madani/pages/1.json")).toEqual({ page: 1 });
    expect(fetcher).toHaveBeenCalledWith("/quran/mushaf/madani/pages/1.json");
    expect(await load("mushaf/madani/pages/2.json")).toBeNull();
  });
});

describe("mushaf config", () => {
  it("parses only whole page numbers in range", () => {
    expect(parseMushafPage("madani", "604")).toBe(604);
    expect(parseMushafPage("madani", "605")).toBeNull();
    expect(parseMushafPage("indopak", "610")).toBe(610);
    expect(parseMushafPage("madani", "01x")).toBeNull();
    expect(parseMushafPage("madani", "0")).toBeNull();
  });

  it("defaults South Asian languages to IndoPak", () => {
    expect(defaultMushafFor("bn")).toBe("indopak");
    expect(defaultMushafFor("ur")).toBe("indopak");
    expect(defaultMushafFor("en")).toBe("madani");
    expect(defaultMushafFor("ar")).toBe("madani");
  });
});
