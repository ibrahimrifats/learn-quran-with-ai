import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { getCountryOptions, type CountryCode } from "@/config/countries";

import { saveProfileDetails, type Gender } from "./profile-api";

describe("getCountryOptions", () => {
  it("names countries in the visitor's language", () => {
    const bengali = getCountryOptions("bn").find((country) => country.code === "BD");
    expect(bengali?.name).toBe("বাংলাদেশ");
  });

  it("covers every code once", () => {
    const codes = getCountryOptions("en").map((country) => country.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("saveProfileDetails", () => {
  // A fake client: records whether the database would have been called.
  const fakeClient = () => {
    const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
    return { client: { from: () => ({ update }) } as unknown as SupabaseClient, update };
  };

  it("rejects values the database would refuse, without a network call", async () => {
    const { client, update } = fakeClient();
    const ok = await saveProfileDetails(client, "user-1", { gender: "robot" as Gender, countryCode: null });
    expect(ok).toBe(false);
    expect(update).not.toHaveBeenCalled();
  });

  it("saves valid optional answers", async () => {
    const { client, update } = fakeClient();
    const ok = await saveProfileDetails(client, "user-1", { gender: null, countryCode: "TR" as CountryCode });
    expect(ok).toBe(true);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ gender: null, country_code: "TR" }));
  });
});
