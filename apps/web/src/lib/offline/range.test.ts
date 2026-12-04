import { describe, expect, it } from "vitest";

import { parseRange } from "./range";

describe("parseRange", () => {
  it("reads an open-ended range", () => {
    expect(parseRange("bytes=0-", 1000)).toEqual({ start: 0, end: 999 });
    expect(parseRange("bytes=200-", 1000)).toEqual({ start: 200, end: 999 });
  });

  it("clamps the end to the body size", () => {
    expect(parseRange("bytes=100-5000", 1000)).toEqual({ start: 100, end: 999 });
  });

  it("reads a suffix range", () => {
    expect(parseRange("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
    expect(parseRange("bytes=-5000", 1000)).toEqual({ start: 0, end: 999 });
  });

  it("rejects missing, malformed, multi-range and unsatisfiable headers", () => {
    expect(parseRange(null, 1000)).toBeNull();
    expect(parseRange("bytes=-", 1000)).toBeNull();
    expect(parseRange("items=0-10", 1000)).toBeNull();
    expect(parseRange("bytes=0-10,20-30", 1000)).toBeNull();
    expect(parseRange("bytes=1000-", 1000)).toBeNull();
    expect(parseRange("bytes=50-10", 1000)).toBeNull();
    expect(parseRange("bytes=-0", 1000)).toBeNull();
  });
});
