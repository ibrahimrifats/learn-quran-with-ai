import { describe, expect, it } from "vitest";

import { MAX_BOOKMARKS, isBookmarked, parseBookmarks, toggleBookmark, type BookmarkData } from "./bookmarks";
import { parseLastRead } from "./last-read";

const empty: BookmarkData = { v: 1, items: [] };

describe("bookmarks", () => {
  it("adds a new ayah at the top and removes it on the second toggle", () => {
    const once = toggleBookmark(toggleBookmark(empty, 1, 1, 10), 2, 255, 20);
    expect(once.items.map((item) => `${item.surah}:${item.ayah}`)).toEqual(["2:255", "1:1"]);
    expect(isBookmarked(once, 2, 255)).toBe(true);

    const twice = toggleBookmark(once, 2, 255, 30);
    expect(isBookmarked(twice, 2, 255)).toBe(false);
    expect(twice.items).toHaveLength(1);
  });

  it(`keeps at most ${MAX_BOOKMARKS} items, dropping the oldest`, () => {
    let data = empty;
    for (let ayah = 1; ayah <= MAX_BOOKMARKS + 5; ayah += 1) data = toggleBookmark(data, 2, ayah, ayah);

    expect(data.items).toHaveLength(MAX_BOOKMARKS);
    expect(data.items[0].ayah).toBe(MAX_BOOKMARKS + 5);
    expect(isBookmarked(data, 2, 1)).toBe(false);
  });

  it("rejects other versions and drops malformed items", () => {
    expect(parseBookmarks({ v: 2, items: [] })).toBeNull();
    expect(parseBookmarks("nope")).toBeNull();
    expect(parseBookmarks(null)).toBeNull();

    const parsed = parseBookmarks({
      v: 1,
      items: [{ surah: 1, ayah: 1, savedAt: 1 }, { surah: 0, ayah: 1, savedAt: 1 }, { surah: "2", ayah: 3, savedAt: 1 }, null],
    });
    expect(parsed?.items).toEqual([{ surah: 1, ayah: 1, savedAt: 1 }]);
  });
});

describe("last read", () => {
  it("accepts a well-formed position and rejects anything else", () => {
    expect(parseLastRead({ v: 1, surah: 18, ayah: 10, at: 5 })).toEqual({ v: 1, surah: 18, ayah: 10, at: 5 });
    expect(parseLastRead({ v: 1, surah: 18, ayah: 1.5, at: 5 })).toBeNull();
    expect(parseLastRead({ surah: 18, ayah: 10, at: 5 })).toBeNull();
  });
});
