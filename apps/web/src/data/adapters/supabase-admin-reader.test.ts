import { describe, expect, it } from "vitest";

import { decodeCursor, encodeCursor, withSenders } from "./supabase-admin-reader";

describe("feedback senders", () => {
  const base = { rating: 5, message: "Great", locale: "en", page_path: "/en", created_at: "2026-12-06T10:00:00Z" };

  it("shows a signed-in user's account email and name", () => {
    const [row] = withSenders(
      [{ ...base, id: "f1", user_id: "u1", email: null }],
      [{ id: "u1", full_name: "Aisha", email: "aisha@example.org" }],
    );
    expect(row).toMatchObject({ userId: "u1", email: "aisha@example.org", name: "Aisha" });
  });

  it("keeps a guest's typed email", () => {
    const [row] = withSenders([{ ...base, id: "f2", user_id: null, email: "guest@example.org" }], []);
    expect(row).toMatchObject({ userId: null, email: "guest@example.org", name: null });
  });

  it("leaves the email empty when the profile is gone", () => {
    const [row] = withSenders([{ ...base, id: "f3", user_id: "u9", email: null }], []);
    expect(row?.email).toBeNull();
  });
});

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
