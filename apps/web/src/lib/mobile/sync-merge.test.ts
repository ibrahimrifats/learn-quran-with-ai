import { describe, expect, it } from "vitest";

import type { RamadanPlanRow } from "@/lib/ramadan/ramadan-sync";

import {
  isValidActivityDay,
  mergeActivityDays,
  mergeAyahRanges,
  mergeProfileSnapshot,
  mergeRamadanRow,
  mobileActivityBatchSchema,
  mobileRamadanPutSchema,
  type ProfileSnapshotRow,
} from "./sync-merge";

describe("sync-merge", () => {
  describe("mergeProfileSnapshot", () => {
    const baseServer: ProfileSnapshotRow = {
      id: "user-1",
      first_name: "Amina",
      full_name: "Amina Rahman",
      gender: "female",
      country_code: "BD",
      app_language: "bn",
      goals: ["daily_reading"],
      arabic_level: "intermediate",
      daily_minutes: 15,
      reading_style: "uthmani",
      onboarding_completed_at: "2026-12-10T10:00:00.000Z",
      details_prompted_at: "2026-12-10T10:00:00.000Z",
      translation_id: "bengali_rwwad",
      show_word_by_word: true,
      show_transliteration: null,
      daily_reminder_at: "06:30",
      verse_of_day_on: null,
      night_surahs_on: null,
      updated_at: "2026-12-12T10:00:00.000Z",
    };

    it("keeps choices an older app does not know about, and clears one sent as null", () => {
      const { merged } = mergeProfileSnapshot(baseServer, { daily_reminder_at: null, updated_at: "2026-12-13T10:00:00.000Z" });
      expect(merged).toMatchObject({ translation_id: "bengali_rwwad", show_word_by_word: true, daily_reminder_at: null });
    });

    it("applies incoming snapshot when updated_at is newer", () => {
      const { merged, changed } = mergeProfileSnapshot(baseServer, {
        first_name: "Amina",
        daily_minutes: 30,
        updated_at: "2026-12-13T10:00:00.000Z",
      });
      expect(changed).toBe(true);
      expect(merged.daily_minutes).toBe(30);
      expect(merged.updated_at).toBe("2026-12-13T10:00:00.000Z");
    });

    it("keeps server snapshot when incoming is older or equal (idempotent)", () => {
      const older = mergeProfileSnapshot(baseServer, {
        daily_minutes: 5,
        updated_at: "2026-12-11T10:00:00.000Z",
      });
      expect(older.changed).toBe(false);
      expect(older.merged.daily_minutes).toBe(15);

      const equal = mergeProfileSnapshot(baseServer, {
        daily_minutes: 5,
        updated_at: "2026-12-12T10:00:00.000Z",
      });
      expect(equal.changed).toBe(false);
      expect(equal.merged.daily_minutes).toBe(15);
    });

    it("clamps far-future client updated_at so skewed clocks cannot permanently lock sync", () => {
      const nowMs = Date.parse("2026-12-13T10:00:00.000Z");
      const first = mergeProfileSnapshot(
        baseServer,
        {
          daily_minutes: 45,
          updated_at: "2099-01-01T00:00:00.000Z",
        },
        nowMs,
      );
      expect(first.changed).toBe(true);
      expect(first.merged.updated_at).toBe("2026-12-13T10:05:00.000Z");

      // A legitimate edit 10 minutes later still wins instead of being locked until 2099.
      const later = mergeProfileSnapshot(
        first.merged,
        {
          daily_minutes: 20,
          updated_at: "2026-12-13T10:10:00.000Z",
        },
        nowMs + 10 * 60 * 1000,
      );
      expect(later.changed).toBe(true);
      expect(later.merged.daily_minutes).toBe(20);
    });
  });

  describe("mergeActivityDays", () => {
    it("takes max per field for the same day and is idempotent", () => {
      const existing = [
        {
          day: "2026-12-13",
          minutes: 10,
          ayat_read: 40,
          practice_sessions: 1,
          updated_at: "2026-12-13T08:00:00.000Z",
        },
      ];
      const incoming = [
        {
          day: "2026-12-13",
          minutes: 25,
          ayat_read: 20,
          practice_sessions: 3,
        },
        {
          day: "2026-12-14",
          minutes: 12,
          ayat_read: 15,
          practice_sessions: 0,
        },
      ];

      const first = mergeActivityDays(existing, incoming, "2026-12-14T12:00:00.000Z");
      expect(first).toEqual([
        {
          day: "2026-12-13",
          minutes: 25,
          ayat_read: 40,
          practice_sessions: 3,
          updated_at: "2026-12-14T12:00:00.000Z",
        },
        {
          day: "2026-12-14",
          minutes: 12,
          ayat_read: 15,
          practice_sessions: 0,
          updated_at: "2026-12-14T12:00:00.000Z",
        },
      ]);

      // Re-sending the exact same batch leaves rows unchanged.
      const second = mergeActivityDays(first, incoming, "2026-12-14T13:00:00.000Z");
      expect(second).toEqual(first);
    });

    it("rejects batches larger than 100 days", () => {
      const days = Array.from({ length: 101 }, (_, i) => ({
        day: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
        minutes: 1,
        ayat_read: 1,
        practice_sessions: 0,
      }));
      expect(mobileActivityBatchSchema.safeParse({ days }).success).toBe(false);
    });

    it("rejects impossible calendar dates and out-of-range future/ancient activity days", () => {
      const nowMs = Date.parse("2026-12-13T10:00:00.000Z");
      expect(isValidActivityDay("2026-02-31", nowMs)).toBe(false);
      expect(isValidActivityDay("2026-02-29", nowMs)).toBe(false);
      expect(isValidActivityDay("2024-02-29", nowMs)).toBe(true);
      expect(isValidActivityDay("2099-12-31", nowMs)).toBe(false);
      expect(isValidActivityDay("1999-01-01", nowMs)).toBe(false);

      expect(
        mobileActivityBatchSchema.safeParse({
          days: [{ day: "2026-02-31", minutes: 5, ayat_read: 10, practice_sessions: 0 }],
        }).success,
      ).toBe(false);

      expect(
        mobileActivityBatchSchema.safeParse({
          days: [{ day: "2099-12-31", minutes: 5, ayat_read: 10, practice_sessions: 0 }],
        }).success,
      ).toBe(false);
    });
  });

  describe("mergeRamadanRow", () => {
    const existing: RamadanPlanRow = {
      user_id: "user-1",
      plan_id: "plan-1",
      year: 1447,
      khatms: 1,
      days: 30,
      start_date: "2026-02-18",
      finish_day: 30,
      unit: "pages",
      mushaf_edition: "madani-604",
      fixed_daily: null,
      skipped_pages: 0,
      sessions: [{ prayer: "fajr", time: "05:10" }],
      skip_dates: [],
      skip_weekdays: [],
      completed_ranges: [[1, 20]],
      pages_read: 20,
      plan_updated_at: "2026-12-12T10:00:00.000Z",
    };

    it("unions completed_ranges and lets newer plan_updated_at win settings", () => {
      const merged = mergeRamadanRow("user-1", existing, {
        plan_id: "plan-1",
        year: 1447,
        khatms: 2,
        days: 30,
        start_date: "2026-02-18",
        finish_day: 29,
        unit: "pages",
        mushaf_edition: "madani-604",
        fixed_daily: null,
        skipped_pages: 0,
        sessions: [{ prayer: "fajr", time: "05:10" }],
        skip_dates: [],
        skip_weekdays: [],
        completed_ranges: [[15, 40]],
        plan_updated_at: "2026-12-13T10:00:00.000Z",
      });

      expect(merged.khatms).toBe(2);
      expect(merged.finish_day).toBe(29);
      expect(merged.completed_ranges).toEqual([[1, 40]]);
      expect(merged.pages_read).toBe(40);
    });

    it("rejects impossible start_date and clamps far-future plan_updated_at", () => {
      expect(
        mobileRamadanPutSchema.safeParse({
          plan_id: "plan-1",
          year: 1447,
          khatms: 1,
          days: 30,
          start_date: "2026-02-31",
          finish_day: 30,
          unit: "pages",
          mushaf_edition: "madani-604",
          fixed_daily: null,
          skipped_pages: 0,
          sessions: [],
          skip_dates: [],
          skip_weekdays: [],
          completed_ranges: [],
          plan_updated_at: "2026-12-13T10:00:00.000Z",
        }).success,
      ).toBe(false);

      const nowMs = Date.parse("2026-12-13T10:00:00.000Z");
      const merged = mergeRamadanRow(
        "user-1",
        existing,
        {
          plan_id: "plan-1",
          year: 1447,
          khatms: 2,
          days: 30,
          start_date: "2026-02-18",
          finish_day: 29,
          unit: "pages",
          mushaf_edition: "madani-604",
          fixed_daily: null,
          skipped_pages: 0,
          sessions: [],
          skip_dates: [],
          skip_weekdays: [],
          completed_ranges: [],
          plan_updated_at: "2099-01-01T00:00:00.000Z",
        },
        nowMs,
      );
      expect(merged.plan_updated_at).toBe("2026-12-13T10:05:00.000Z");
    });
  });

  describe("exact Ramadan ayat", () => {
    const plan = {
      plan_id: "ramadan-1448", year: 1448, khatms: 2, days: 30, start_date: "2027-02-08", finish_day: 30,
      unit: "pages" as const, mushaf_edition: "madani-604" as const, fixed_daily: null, skipped_pages: 0,
      sessions: [], skip_dates: [], skip_weekdays: [], completed_ranges: [[605, 609]] as [number, number][],
      plan_updated_at: "2027-02-09T10:00:00.000Z",
    };

    it("accepts pages of a second khatm (605 and up)", () => {
      expect(mobileRamadanPutSchema.safeParse(plan).success).toBe(true);
      expect(mobileRamadanPutSchema.safeParse({ ...plan, completed_ranges: [[1, 6041]] }).success).toBe(false);
    });

    it("counts an ayah once per khatm, however often it is logged", () => {
      expect(mergeAyahRanges([[2, 5, 9], [1, 206, 216], [1, 206, 216], [1, 217, 220]])).toEqual([[1, 206, 220], [2, 5, 9]]);
    });

    it("keeps stored ayat when a client leaves them out", () => {
      const first = mergeRamadanRow("u", null, { ...plan, completed_ayahs: [[1, 0, 6]] });
      expect(mergeRamadanRow("u", first, plan).completed_ayahs).toEqual([[1, 0, 6]]);
      expect(mergeRamadanRow("u", null, plan).completed_ayahs).toBeNull();
    });
  });
});
