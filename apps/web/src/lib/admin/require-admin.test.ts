import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: () => undefined }));
vi.mock("@/lib/supabase/server", () => ({ createSessionSupabase: async () => ({}) }));

import { isAdminUser } from "./require-admin";

describe("isAdminUser", () => {
  it("accepts a user whose app_metadata role is admin", () => {
    expect(isAdminUser({ app_metadata: { provider: "google", role: "admin" } })).toBe(true);
  });

  it("rejects other roles and look-alike values", () => {
    expect(isAdminUser({ app_metadata: { role: "editor" } })).toBe(false);
    expect(isAdminUser({ app_metadata: { role: "Admin" } })).toBe(false);
    expect(isAdminUser({ app_metadata: { role: ["admin"] } })).toBe(false);
    expect(isAdminUser({ app_metadata: { role: true } })).toBe(false);
  });

  it("rejects users with no role or no app_metadata", () => {
    expect(isAdminUser({ app_metadata: { provider: "google" } })).toBe(false);
    expect(isAdminUser({ app_metadata: {} })).toBe(false);
    expect(isAdminUser({ app_metadata: null })).toBe(false);
    expect(isAdminUser({})).toBe(false);
  });

  it("ignores a role the user wrote into their own user_metadata", () => {
    // user_metadata is editable by the user (auth.updateUser), so it never counts.
    expect(isAdminUser({ user_metadata: { role: "admin" } } as never)).toBe(false);
  });

  it("rejects a signed-out visitor", () => {
    expect(isAdminUser(null)).toBe(false);
  });
});
