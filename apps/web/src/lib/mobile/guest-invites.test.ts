import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/admin", () => ({ getAdminSupabase: () => null }));

const { guestClaimSchema } = await import("./guest-invites");

describe("guestClaimSchema", () => {
  it.each([
    "abcd2345",
    "  ABCD2345 ",
    "https://learnquranwithai.org/i/abcd2345",
    "https://learnquranwithai.org/bn/i/ABCD2345/?utm=x",
  ])("finds the code in %s", (code) => {
    expect(guestClaimSchema.parse({ code }).code).toBe("abcd2345");
  });
});
