import { describe, expect, it } from "vitest";

import {
  activePendingInvite,
  detectPlatform,
  inviteUrl,
  normalizeInviteCode,
  PENDING_INVITE_MAX_AGE_MS,
  playStoreUrl,
} from "./invite-code";

describe("normalizeInviteCode", () => {
  it("accepts codes in any case, with spaces, or inside a pasted link", () => {
    expect(normalizeInviteCode(" AbCd2345 ")).toBe("abcd2345");
    expect(normalizeInviteCode("https://learnquranwithai.org/i/abcd2345")).toBe("abcd2345");
    expect(normalizeInviteCode("https://learnquranwithai.org/bn/i/ABCD2345?x=1")).toBe("abcd2345");
  });

  it("rejects look-alike letters, wrong lengths and empty input", () => {
    expect(normalizeInviteCode("abcd2340")).toBeNull(); // 0
    expect(normalizeInviteCode("abcd234l")).toBeNull(); // l
    expect(normalizeInviteCode("abcd234")).toBeNull();
    expect(normalizeInviteCode("")).toBeNull();
    expect(normalizeInviteCode(null)).toBeNull();
  });
});

describe("links", () => {
  it("builds the invite URL", () => {
    expect(inviteUrl("https://learnquranwithai.org/", "abcd2345")).toBe("https://learnquranwithai.org/i/abcd2345");
  });

  it("passes the code to Google Play as an encoded referrer", () => {
    expect(playStoreUrl("com.noor.quran", "abcd2345")).toBe(
      "https://play.google.com/store/apps/details?id=com.noor.quran&referrer=code%3Dabcd2345",
    );
    expect(playStoreUrl("com.noor.quran", null)).toBe("https://play.google.com/store/apps/details?id=com.noor.quran");
  });

  it("detects the platform from the user agent", () => {
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 15; Pixel 9)")).toBe("android");
    expect(detectPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("web");
  });
});

describe("activePendingInvite", () => {
  const now = 10 * PENDING_INVITE_MAX_AGE_MS;

  it("keeps a code for 30 days", () => {
    expect(activePendingInvite({ code: "abcd2345", at: now - PENDING_INVITE_MAX_AGE_MS }, now)).toBe("abcd2345");
    expect(activePendingInvite({ code: "abcd2345", at: now - PENDING_INVITE_MAX_AGE_MS - 1 }, now)).toBeNull();
    expect(activePendingInvite(null, now)).toBeNull();
  });
});
