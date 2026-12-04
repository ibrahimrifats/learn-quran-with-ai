import { describe, expect, it } from "vitest";

import { formatBytes } from "./format-bytes";

describe("formatBytes", () => {
  it("uses MB with one decimal for small sizes", () => {
    expect(formatBytes(748_360, "en")).toBe("0.7 MB");
  });

  it("drops decimals from 10 MB up", () => {
    expect(formatBytes(116_359_676, "en")).toBe("111 MB");
  });

  it("switches to GB", () => {
    expect(formatBytes(1_694_498_816, "en")).toBe("1.6 GB");
  });
});
