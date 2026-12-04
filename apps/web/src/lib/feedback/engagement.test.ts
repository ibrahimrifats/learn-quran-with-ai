import { describe, expect, it } from "vitest";

import {
  EMPTY_ENGAGEMENT,
  daysBetween,
  isEligibleForPrompt,
  markFeedbackDone,
  registerCheck,
  registerVisit,
  type EngagementState,
} from "./engagement";

const visitOn = (state: EngagementState, ...days: string[]) => days.reduce(registerVisit, state);

describe("engagement rules", () => {
  it("is not eligible with 5 days but no checks", () => {
    const state = visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05");
    expect(isEligibleForPrompt(state)).toBe(false);
  });

  it("is not eligible with 2 checks but only 4 days", () => {
    const state = registerCheck(registerCheck(visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04")));
    expect(isEligibleForPrompt(state)).toBe(false);
  });

  it("is eligible with 2 checks and 5 distinct days", () => {
    const state = registerCheck(
      registerCheck(visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05")),
    );
    expect(isEligibleForPrompt(state)).toBe(true);
  });

  it("counts the same day once", () => {
    const state = visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-01", "2026-12-01");
    expect(state.days).toHaveLength(1);
  });

  it("restarts at day 1 when 30 days pass before reaching 5 days", () => {
    const state = visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-05", "2026-12-20", "2026-12-31");
    expect(state.days).toEqual(["2026-12-31"]);
    expect(state.windowStart).toBe("2026-12-31");
  });

  it("keeps counting on day 29 of the window", () => {
    const state = visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-30");
    expect(state.days).toEqual(["2026-12-01", "2026-12-30"]);
  });

  it("never asks again once feedback was sent", () => {
    const ready = registerCheck(
      registerCheck(visitOn(EMPTY_ENGAGEMENT, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05")),
    );
    expect(isEligibleForPrompt(markFeedbackDone(ready, "2026-12-05"))).toBe(false);
  });

  it("measures days across month and year ends", () => {
    expect(daysBetween("2026-12-31", "2027-01-02")).toBe(2);
  });
});
