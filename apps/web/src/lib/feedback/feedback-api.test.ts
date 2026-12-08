import { describe, expect, it } from "vitest";

import { MESSAGE_MAX_LENGTH, validateFeedback, type FeedbackInput } from "./feedback-api";

const base = (overrides: Partial<FeedbackInput> = {}): FeedbackInput => ({
  type: "idea",
  area: "Reading",
  rating: 5,
  message: "Love the clean reading view.",
  email: "",
  locale: "en",
  pagePath: "/en",
  ...overrides,
});

describe("validateFeedback", () => {
  it("allows optional email for both guests and signed-in users", () => {
    expect(validateFeedback(base({ email: "" }))).toBeNull();
    expect(validateFeedback(base({ email: "reader@example.com" }))).toBeNull();
  });

  it("rejects malformed email when one is typed", () => {
    expect(validateFeedback(base({ email: "not-an-email" }))).toBe("emailInvalid");
  });

  it("requires either a rating or a message", () => {
    expect(validateFeedback(base({ rating: null, message: "   " }))).toBe("contentRequired");
    expect(validateFeedback(base({ rating: 4, message: "" }))).toBeNull();
  });

  it("enforces message max length", () => {
    expect(validateFeedback(base({ message: "a".repeat(MESSAGE_MAX_LENGTH + 1) }))).toBe("messageTooLong");
  });
});
