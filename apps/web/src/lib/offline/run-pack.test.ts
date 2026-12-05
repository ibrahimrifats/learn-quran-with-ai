import { describe, expect, it, vi } from "vitest";

import { runPack, type PackCache } from "./run-pack";

function fakeCache(initial: string[] = []): PackCache & { urls: Set<string> } {
  const urls = new Set(initial);
  return {
    urls,
    match: async (url) => (urls.has(url) ? new Response("cached") : undefined),
    put: async (url) => {
      urls.add(url);
    },
  };
}

const ok = () => Promise.resolve(new Response("ok"));

describe("runPack", () => {
  it("downloads every missing URL and stores it", async () => {
    const cache = fakeCache();
    const fetcher = vi.fn(ok);

    const result = await runPack(["/a", "/b", "/c"], cache, { fetcher });

    expect(result).toEqual({ done: 3, failed: 0, total: 3, aborted: false });
    expect([...cache.urls].sort()).toEqual(["/a", "/b", "/c"]);
  });

  it("is idempotent: cached URLs count as done without a request", async () => {
    const cache = fakeCache(["/a", "/b"]);
    const fetcher = vi.fn(ok);

    const result = await runPack(["/a", "/b", "/c"], cache, { fetcher });

    expect(result.done).toBe(3);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith("/c", expect.anything());
  });

  it("counts failures and keeps going", async () => {
    const cache = fakeCache();
    const fetcher = vi.fn((url: string) =>
      url === "/bad" ? Promise.resolve(new Response("", { status: 500 })) : ok(),
    ) as unknown as typeof fetch;

    const result = await runPack(["/a", "/bad", "/c"], cache, { fetcher });

    expect(result).toMatchObject({ done: 2, failed: 1 });
    expect(cache.urls.has("/bad")).toBe(false);
  });

  it("never stores a redirected response", async () => {
    const cache = fakeCache();
    const redirected = new Response("moved");
    Object.defineProperty(redirected, "redirected", { value: true });

    const result = await runPack(["/a"], cache, { fetcher: () => Promise.resolve(redirected) });

    expect(result.failed).toBe(1);
    expect(cache.urls.size).toBe(0);
  });

  it("stops when aborted", async () => {
    const cache = fakeCache();
    const controller = new AbortController();
    const fetcher = vi.fn(async () => {
      controller.abort();
      return new Response("ok");
    });

    const result = await runPack(["/a", "/b", "/c", "/d"], cache, {
      fetcher,
      concurrency: 1,
      signal: controller.signal,
    });

    expect(result.aborted).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("awaits beforeEach before every download, never for a cached URL", async () => {
    const cache = fakeCache(["/a"]);
    const order: string[] = [];
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      order.push(`fetch ${String(url)}`);
      return new Response("ok");
    });

    await runPack(["/a", "/b", "/c"], cache, {
      fetcher,
      concurrency: 1,
      beforeEach: async () => {
        order.push("idle");
      },
    });

    expect(order).toEqual(["idle", "fetch /b", "idle", "fetch /c"]);
  });
});
