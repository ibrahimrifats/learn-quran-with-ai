import { describe, expect, it, vi } from "vitest";

import { StaticRecitationTimingReader } from "./static-recitation-timings";

const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

describe("StaticRecitationTimingReader", () => {
  it("reads a surah's timings by ayah number", async () => {
    const fetcher = vi.fn(() => json({ reciter: "r", source: "s", ayat: { "1": [[0, 500], [500, 900]] } }));
    const reader = new StaticRecitationTimingReader("/quran", fetcher);

    const timings = await reader.getSurahTimings(1);

    expect(fetcher).toHaveBeenCalledWith("/quran/timings/1.json");
    expect(timings?.get(1)).toEqual([[0, 500], [500, 900]]);
  });

  it("fetches each surah once", async () => {
    const fetcher = vi.fn(() => json({ ayat: {} }));
    const reader = new StaticRecitationTimingReader("/quran", fetcher);

    await Promise.all([reader.getSurahTimings(2), reader.getSurahTimings(2)]);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("returns null for a missing file and tries again next time", async () => {
    const fetcher = vi.fn(() => Promise.resolve(new Response("", { status: 404 })));
    const reader = new StaticRecitationTimingReader("/quran", fetcher);

    expect(await reader.getSurahTimings(3)).toBeNull();
    await reader.getSurahTimings(3);

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("returns null when offline instead of throwing", async () => {
    const reader = new StaticRecitationTimingReader("/quran", () => Promise.reject(new TypeError("offline")));

    expect(await reader.getSurahTimings(4)).toBeNull();
  });
});
