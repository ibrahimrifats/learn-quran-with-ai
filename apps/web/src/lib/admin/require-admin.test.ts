import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: () => undefined }));
vi.mock("@/lib/supabase/server", () => ({ createSessionSupabase: async () => ({}) }));

import { isAdminUser } from "./require-admin";

const confirmed = "2026-01-01T00:00:00Z";

describe("isAdminUser", () => {
  it("accepts the configured email, ignoring case and spaces", () => {
    expect(isAdminUser({ email: "Admin@Example.com", email_confirmed_at: confirmed }, " admin@example.com ")).toBe(true);
  });

  it("rejects another email", () => {
    expect(isAdminUser({ email: "x@example.com", email_confirmed_at: confirmed }, "admin@example.com")).toBe(false);
  });

  it("rejects an unconfirmed email", () => {
    expect(isAdminUser({ email: "admin@example.com", email_confirmed_at: null }, "admin@example.com")).toBe(false);
  });

  it("rejects everyone when ADMIN_EMAIL is empty or missing", () => {
    expect(isAdminUser({ email: "", email_confirmed_at: confirmed }, "")).toBe(false);
    expect(isAdminUser({ email: "a@b.co", email_confirmed_at: confirmed }, undefined)).toBe(false);
  });

  it("rejects a signed-out visitor", () => {
    expect(isAdminUser(null, "admin@example.com")).toBe(false);
  });
});
