import { describe, expect, it } from "vitest";

import {
  EMPTY_ENGAGEMENT,
  daysBetween,
  isEligibleForPrompt,
  isReadingPath,
  markFeedbackDone,
  registerVisit,
} from "./engagement";

describe("feedback engagement rules", () => {
  it("becomes eligible once the reader has visited at least 2 times", () => {
    const visit1 = registerVisit(EMPTY_ENGAGEMENT, "2026-12-08");
    expect(visit1.visits).toBe(1);
    expect(isEligibleForPrompt(visit1)).toBe(false);

    const visit2 = registerVisit(visit1, "2026-12-08");
    expect(visit2.visits).toBe(2);
    expect(isEligibleForPrompt(visit2)).toBe(true);
  });

  it("stops prompting permanently once feedback has been sent", () => {
    let state = registerVisit(EMPTY_ENGAGEMENT, "2026-12-08");
    state = registerVisit(state, "2026-12-09");
    expect(isEligibleForPrompt(state)).toBe(true);

    const done = markFeedbackDone(state, "2026-12-09");
    expect(isEligibleForPrompt(done)).toBe(false);
    expect(isEligibleForPrompt(registerVisit(done, "2026-12-10"))).toBe(false);
  });

  it("computes whole days between local YYYY-MM-DD strings across DST", () => {
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
  });

  it("identifies surah and ayah reading paths so feedback stays quiet during reading", () => {
    expect(isReadingPath("/en/surah/al-fatihah")).toBe(true);
    expect(isReadingPath("/bn/surah/yunus")).toBe(true);
    expect(isReadingPath("/en/surah/al-baqarah/255")).toBe(true);
    expect(isReadingPath("/surah/al-fatihah")).toBe(true);

    expect(isReadingPath("/en")).toBe(false);
    expect(isReadingPath("/en/surah")).toBe(false);
    expect(isReadingPath("/en/surah/")).toBe(false);
    expect(isReadingPath("/en/learn")).toBe(false);
    expect(isReadingPath("/en/dashboard")).toBe(false);
    expect(isReadingPath("/en/settings")).toBe(false);
    expect(isReadingPath("/en/ramadan")).toBe(false);
  });
});
