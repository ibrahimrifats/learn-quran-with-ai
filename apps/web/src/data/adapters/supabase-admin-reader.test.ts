import { describe, expect, it } from "vitest";

import { decodeCursor, encodeCursor } from "./supabase-admin-reader";

describe("admin cursor", () => {
  const row = { createdAt: "2026-12-01T10:20:30.123456+00:00", id: "0b1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d" };

  it("round-trips", () => {
    expect(decodeCursor(encodeCursor(row))).toEqual(row);
  });

  it("rejects junk, so it never reaches the query filter", () => {
    expect(decodeCursor("x),id.gt.0|y")).toBeNull();
    expect(decodeCursor(null)).toBeNull();
  });
});
