import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { ayahIndex } from "@/lib/account/ayah-index";

import { SupabaseAccount } from "./supabase-account";

/**
 * The account fixtures in data/contract/account are what the iOS and
 * Android apps decode in their tests (mobile-contract.md §9). These checks
 * run them through the web's own code, so a fixture can never drift from
 * what the web accepts. The SQL tests run the request fixtures against the
 * real migration.
 */
const fixture = (name: string): unknown =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../../../../../data/contract/account/${name}`, import.meta.url)), "utf8"),
  );

const accountReturning = (data: unknown) => new SupabaseAccount(async () => ({ rpc: async () => ({ data, error: null }) }));

describe("account contract fixtures", () => {
  it("ayah index vectors match the web", () => {
    const { vectors, invalid } = fixture("ayah-index-vectors.json") as {
      vectors: { surah: number; ayah: number; index: number }[];
      invalid: { surah: number; ayah: number }[];
    };
    for (const v of vectors) expect(ayahIndex(v.surah, v.ayah)).toBe(v.index);
    for (const v of invalid) expect(ayahIndex(v.surah, v.ayah)).toBeNull();
  });

  it("responses decode with the web adapter", async () => {
    await expect(accountReturning(fixture("dashboard.response.json")).dashboard()).resolves.toEqual(fixture("dashboard.response.json"));
    await expect(accountReturning(fixture("sync-reading.response.json")).syncReading([], null)).resolves.toEqual({
      status: "ok",
      newlyRewarded: 3,
    });
    await expect(accountReturning(fixture("invited-friends.response.json")).friends(null)).resolves.toHaveLength(2);
    await expect(accountReturning(fixture("claim-invite.response.json")).claim("k7mq2xpa", "android")).resolves.toBe("claimed");
    await expect(accountReturning(fixture("invite-info.response.json")).info("k7mq2xpa")).resolves.toEqual({
      valid: true,
      inviterFirstName: "Ibrahim",
    });
  });
});
