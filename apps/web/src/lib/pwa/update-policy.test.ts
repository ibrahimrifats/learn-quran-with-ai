import { describe, expect, it } from "vitest";

import {
  isNewerBuild,
  isPlainSameTabClick,
  MIN_CHECK_GAP_MS,
  shouldCheck,
  STARTUP_WINDOW_MS,
  updateAction,
} from "./update-policy";

describe("shouldCheck", () => {
  it("checks the first time and after the gap", () => {
    expect(shouldCheck(10_000_000, 0, true)).toBe(true);
    expect(shouldCheck(MIN_CHECK_GAP_MS + 5, 5, true)).toBe(true);
  });

  it("skips checks too close together, and when offline", () => {
    expect(shouldCheck(1000 + MIN_CHECK_GAP_MS - 1, 1000, true)).toBe(false);
    expect(shouldCheck(10_000_000, 0, false)).toBe(false);
  });
});

describe("isNewerBuild", () => {
  it("is true only for a different, known build", () => {
    expect(isNewerBuild("b2", "b1")).toBe(true);
    expect(isNewerBuild("b1", "b1")).toBe(false);
    expect(isNewerBuild(null, "b1")).toBe(false);
    expect(isNewerBuild("b2", "dev")).toBe(false);
  });
});

describe("updateAction", () => {
  it("reloads right away just after opening, when nothing is in progress", () => {
    expect(updateAction(STARTUP_WINDOW_MS - 1, false)).toBe("reload-now");
  });

  it("waits for a tap later on, or while something is in progress", () => {
    expect(updateAction(STARTUP_WINDOW_MS + 1, false)).toBe("wait-for-tap");
    expect(updateAction(100, true)).toBe("wait-for-tap");
  });
});

describe("isPlainSameTabClick", () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
  const link = { href: "/bn/surah/al-baqarah", target: "", hasDownload: false };
  const location = { origin: "https://noor.test", pathname: "/bn", search: "" };

  it("accepts a plain click on an in-app link", () => {
    expect(isPlainSameTabClick(click, link, location)).toBe(true);
  });

  it("leaves modified clicks, new tabs, downloads and other sites alone", () => {
    expect(isPlainSameTabClick({ ...click, ctrlKey: true }, link, location)).toBe(false);
    expect(isPlainSameTabClick({ ...click, button: 1 }, link, location)).toBe(false);
    expect(isPlainSameTabClick(click, { ...link, target: "_blank" }, location)).toBe(false);
    expect(isPlainSameTabClick(click, { ...link, hasDownload: true }, location)).toBe(false);
    expect(isPlainSameTabClick(click, { ...link, href: "https://example.com/" }, location)).toBe(false);
  });

  it("ignores a hash link on the same page", () => {
    expect(isPlainSameTabClick(click, { ...link, href: "/bn#top" }, location)).toBe(false);
  });
});
